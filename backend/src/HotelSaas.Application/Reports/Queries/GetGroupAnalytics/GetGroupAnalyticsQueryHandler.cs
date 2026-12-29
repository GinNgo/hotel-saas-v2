using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Validation;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Invoices;
using HotelSaas.Application.Reports.Common;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Reports.Queries.GetGroupAnalytics;

/// <summary>
/// Handler xử lý tổng hợp dữ liệu kinh doanh, công suất phòng và hiệu suất chuỗi khách sạn.
/// </summary>
public sealed class GetGroupAnalyticsQueryHandler : IRequestHandler<GetGroupAnalyticsQuery, ApiResponse<GroupAnalyticsDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _currentTenantService;
    private readonly ICurrentPropertyService? _currentPropertyService;

    public GetGroupAnalyticsQueryHandler(
        IApplicationDbContext context,
        ICurrentTenantService currentTenantService,
        ICurrentPropertyService? currentPropertyService = null)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _currentTenantService = currentTenantService ?? throw new ArgumentNullException(nameof(currentTenantService));
        _currentPropertyService = currentPropertyService;
    }

    public async Task<ApiResponse<GroupAnalyticsDto>> Handle(GetGroupAnalyticsQuery request, CancellationToken cancellationToken)
    {
        var tenantId = _currentTenantService.TenantId;
        if (!tenantId.HasValue || tenantId == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Yêu cầu thông tin Tenant hợp lệ để truy vấn phân tích chuỗi khách sạn.");
        }

        if (_currentPropertyService == null || !_currentPropertyService.IsTenantWide)
        {
            throw new ForbiddenException(
                "ERR_PROPERTY_FORBIDDEN",
                "Chỉ tài khoản cấp Chuỗi/Tập đoàn (Tenant-Wide) mới có quyền truy cập báo cáo hợp nhất đa chi nhánh.");
        }

        var today = Ai.Common.AiHelper.GetVietnamToday();
        var effectiveFrom = request.FromDate ?? today.AddDays(-29);
        var effectiveTo = request.ToDate ?? today;

        if (effectiveFrom > effectiveTo)
        {
            effectiveFrom = today.AddDays(-29);
            effectiveTo = today;
        }

        BusinessDateRange.EnsureSupportedBounds(effectiveFrom, effectiveTo);
        var excludedPropertyIds = _currentPropertyService.ExcludedPropertyIds;

        // 1. Tải toàn bộ chi nhánh thuộc Tenant (loại trừ chi nhánh đã bị thu hồi quyền - PO Decision 3)
        var propertiesQuery = _context.Properties
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(p => p.TenantId == tenantId.Value);

        if (excludedPropertyIds is { Count: > 0 })
        {
            propertiesQuery = propertiesQuery.Where(p => !excludedPropertyIds.Contains(p.Id));
        }

        var properties = await propertiesQuery
            .OrderBy(p => p.Name)
            .ToListAsync(cancellationToken);

        if (properties.Count == 0)
        {
            return ApiResponse.Ok(new GroupAnalyticsDto
            {
                TenantId = tenantId.Value,
                FromDate = effectiveFrom.ToString("yyyy-MM-dd"),
                ToDate = effectiveTo.ToString("yyyy-MM-dd")
            });
        }

        var propertyIds = properties.Select(p => p.Id).ToList();

        var roomsByProperty = await RoomCapacity.LoadAsync(
            _context, tenantId.Value, propertyIds, null, effectiveFrom, effectiveTo, cancellationToken);

        // Count active rooms with a live check-in independently of the historical reporting window.
        var checkedIn = _context.Reservations.IgnoreQueryFilters().AsNoTracking()
            .Where(r => r.TenantId == tenantId.Value && propertyIds.Contains(r.PropertyId) &&
                        r.Status == ReservationStatus.CheckedIn);
        var occupiedByProperty = await _context.Rooms.IgnoreQueryFilters().AsNoTracking()
            .Where(room => room.TenantId == tenantId.Value && propertyIds.Contains(room.PropertyId) &&
                           room.IsActive && checkedIn.Any(r => r.PropertyId == room.PropertyId && r.RoomId == room.Id))
            .GroupBy(room => room.PropertyId)
            .Select(group => new { PropertyId = group.Key, Count = group.Count() })
            .ToDictionaryAsync(row => row.PropertyId, row => row.Count, cancellationToken);

        // 3. Tải đơn đặt phòng trong kỳ báo cáo
        var allReservations = await _context.Reservations
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(r => r.TenantId == tenantId.Value &&
                        propertyIds.Contains(r.PropertyId) &&
                        r.CheckInDate <= effectiveTo &&
                        (r.CheckOutDate > effectiveFrom || r.CheckInDate == effectiveFrom))
            .Select(r => new
            {
                r.PropertyId,
                r.CheckInDate,
                r.CheckOutDate,
                r.TotalAmount,
                r.Notes,
                r.NumberOfGuests,
                r.Status,
                r.GuestUserId,
                r.BuyerCompanyName
            })
            .ToListAsync(cancellationToken);

        var validReservations = allReservations
            .Where(r => r.Status != ReservationStatus.Cancelled &&
                        r.Status != ReservationStatus.NoShow &&
                        r.Status != ReservationStatus.PendingPayment)
            .Select(r => new
            {
                r.PropertyId, r.CheckInDate, r.CheckOutDate, r.TotalAmount, r.NumberOfGuests,
                r.GuestUserId, r.BuyerCompanyName,
                Allocation = StayAllocation.Calculate(r.CheckInDate, r.CheckOutDate, r.TotalAmount, r.Notes,
                    effectiveFrom, effectiveTo)
            })
            .Where(r => r.Allocation.SoldUnits > 0)
            .ToList();

        // 4. Tải thanh toán đã hoàn tất
        var (fromUtc, toUtcExclusive) = ReportPaymentPeriod.UtcBounds(effectiveFrom, effectiveTo);

        var payments = _context.Payments
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(p => p.TenantId == tenantId.Value &&
                        propertyIds.Contains(p.PropertyId) &&
                        p.PaidAtUtc >= fromUtc &&
                        p.PaidAtUtc < toUtcExclusive);
        var paymentTotals = await InvoiceLedgerScope.CompletedReceipts(payments)
            .GroupBy(payment => payment.Method)
            .Select(group => new { Method = group.Key, Amount = group.Sum(payment => payment.Amount), Count = group.Count() })
            .ToListAsync(cancellationToken);
        var totalPaymentCount = paymentTotals.Sum(payment => payment.Count);
        decimal paymentAmount(PaymentMethod method) => paymentTotals.FirstOrDefault(payment => payment.Method == method)?.Amount ?? 0m;
        int paymentCount(PaymentMethod method) => paymentTotals.FirstOrDefault(payment => payment.Method == method)?.Count ?? 0;

        // 5. Tính toán chỉ số cho từng chi nhánh
        var propertyMetrics = new List<PropertyPerformanceDto>();
        var totalPortfolioSoldNights = 0;
        var totalPortfolioAvailableNights = 0;
        decimal totalPortfolioRevenue = 0m;
        decimal portfolioRoomRevenue = 0m;
        var totalPortfolioGuests = 0;

        foreach (var p in properties)
        {
            var (totalRooms, availableNights) = roomsByProperty.GetValueOrDefault(p.Id);
            totalPortfolioAvailableNights += availableNights;

            // Số phòng đang ở tại thời điểm hiện tại
            var currentlyOccupied = occupiedByProperty.GetValueOrDefault(p.Id);
            var currentlyAvailable = Math.Max(0, totalRooms - currentlyOccupied);

            var pRes = validReservations.Where(r => r.PropertyId == p.Id).ToList();
            var soldNights = 0;
            decimal pRevenue = 0m;

            decimal roomRevenue = 0m;
            foreach (var r in pRes)
            {
                var allocation = r.Allocation;
                soldNights += allocation.SoldUnits;
                totalPortfolioGuests += r.NumberOfGuests;
                pRevenue += allocation.Total;
                roomRevenue += allocation.Room;
            }

            portfolioRoomRevenue += roomRevenue;
            pRevenue = Math.Round(pRevenue, 0);
            totalPortfolioSoldNights += soldNights;
            totalPortfolioRevenue += pRevenue;

            var occRate = availableNights > 0
                ? Math.Min(100.0, Math.Round((double)soldNights / availableNights * 100, 1))
                : 0.0;

            var adr = soldNights > 0 ? Math.Round(roomRevenue / soldNights, 0) : 0m;
            var revPar = availableNights > 0 ? Math.Round(roomRevenue / availableNights, 0) : 0m;

            propertyMetrics.Add(new PropertyPerformanceDto
            {
                PropertyId = p.Id,
                PropertyName = p.Name,
                PropertyCode = p.Code,
                City = p.City,
                StarRating = p.StarRating,
                TotalRooms = totalRooms,
                AvailableRooms = currentlyAvailable,
                OccupiedRooms = currentlyOccupied,
                TotalSoldNights = soldNights,
                Revenue = pRevenue,
                OccupancyRate = occRate,
                Adr = adr,
                RevPar = revPar,
                BookingsCount = pRes.Count
            });
        }

        // 6. Gán tỷ trọng đóng góp doanh thu và thứ hạng (Ranking)
        foreach (var pm in propertyMetrics)
        {
            pm.RevenueContributionPercent = totalPortfolioRevenue > 0
                ? Math.Round((double)(pm.Revenue / totalPortfolioRevenue * 100), 1)
                : (propertyMetrics.Count > 0 ? Math.Round(100.0 / propertyMetrics.Count, 1) : 0.0);

            if (pm.OccupancyRate >= 70.0 || pm.RevenueContributionPercent >= 40.0)
            {
                pm.PerformanceRank = "Top Performer";
                pm.PerformanceBadge = pm.OccupancyRate >= 70.0 ? "Công suất cao" : "Dẫn đầu doanh thu";
            }
            else if (pm.OccupancyRate >= 40.0)
            {
                pm.PerformanceRank = "Standard";
                pm.PerformanceBadge = "Đạt chuẩn";
            }
            else
            {
                pm.PerformanceRank = "Needs Attention";
                pm.PerformanceBadge = "Cần tối ưu";
            }
        }

        // Sắp xếp danh sách chi nhánh theo doanh thu giảm dần
        propertyMetrics = propertyMetrics.OrderByDescending(m => m.Revenue).ToList();

        // 7. Tính chỉ số bình quân toàn chuỗi
        var portfolioOccRate = totalPortfolioAvailableNights > 0
            ? Math.Min(100.0, Math.Round((double)totalPortfolioSoldNights / totalPortfolioAvailableNights * 100, 1))
            : 0.0;

        var portfolioAdr = totalPortfolioSoldNights > 0
            ? Math.Round(portfolioRoomRevenue / totalPortfolioSoldNights, 0)
            : 0m;

        var portfolioRevPar = totalPortfolioAvailableNights > 0
            ? Math.Round(portfolioRoomRevenue / totalPortfolioAvailableNights, 0)
            : 0m;

        var cancelledBookings = allReservations.Count(r => r.Status == ReservationStatus.Cancelled);
        var cancellationRate = allReservations.Count > 0
            ? Math.Round((double)cancelledBookings / allReservations.Count * 100, 1)
            : 0.0;

        // 8. Tạo chuỗi dữ liệu xu hướng doanh thu hàng ngày theo cơ sở (Daily Trends)
        var dailyTrends = new List<GroupDailyRevenueDto>();
        for (var d = effectiveFrom; d <= effectiveTo; d = d.AddDays(1))
        {
            var dayPoint = new GroupDailyRevenueDto
            {
                Date = d.ToString("yyyy-MM-dd"),
                DisplayDate = d.ToString("dd/MM")
            };

            decimal dayTotal = 0m;
            foreach (var p in properties)
            {
                var pDayRes = validReservations
                    .Where(r => r.PropertyId == p.Id &&
                                ((r.CheckInDate == r.CheckOutDate && r.CheckInDate == d) ||
                                 (r.CheckInDate <= d && r.CheckOutDate > d)))
                    .ToList();

                var pDayRev = pDayRes.Sum(r =>
                {
                    var nights = Math.Max(1, r.CheckOutDate.DayNumber - r.CheckInDate.DayNumber);
                    return r.TotalAmount / nights;
                });

                dayPoint.RevenueByProperty[p.Name] = Math.Round(pDayRev, 0);
                dayTotal += pDayRev;
            }

            dayPoint.TotalRevenue = Math.Round(dayTotal, 0);
            dailyTrends.Add(dayPoint);
        }

        // 9. Phân bổ kênh đặt phòng (Channel Distribution)
        // One channel per stay. A company billing address alone does not turn an online
        // booking into a second booking. Use the same portion of the stay as the KPI totals.
        var online = validReservations.Where(r => r.GuestUserId.HasValue).ToList();
        var corporate = validReservations.Where(r => !r.GuestUserId.HasValue &&
            !string.IsNullOrWhiteSpace(r.BuyerCompanyName)).ToList();
        var walkIn = validReservations.Where(r => !r.GuestUserId.HasValue &&
            string.IsNullOrWhiteSpace(r.BuyerCompanyName)).ToList();
        var onlineCount = online.Count;
        var onlineRev = Math.Round(online.Sum(r => r.Allocation.Total));
        var corporateCount = corporate.Count;
        var corporateRev = Math.Round(corporate.Sum(r => r.Allocation.Total));
        var walkInCount = walkIn.Count;
        var walkInRev = Math.Round(walkIn.Sum(r => r.Allocation.Total));

        var totalResCount = Math.Max(1, validReservations.Count);
        var channelList = new List<GroupChannelDistributionDto>
        {
            new()
            {
                Channel = "Trực tuyến (Website B2C / Portal)",
                BookingsCount = onlineCount,
                Revenue = onlineRev,
                Percentage = Math.Round((double)onlineCount / totalResCount * 100, 1)
            },
            new()
            {
                Channel = "Doanh nghiệp / Hợp đồng",
                BookingsCount = corporateCount,
                Revenue = corporateRev,
                Percentage = Math.Round((double)corporateCount / totalResCount * 100, 1)
            },
            new()
            {
                Channel = "Khách vãng lai / Lễ tân Walk-In",
                BookingsCount = walkInCount,
                Revenue = walkInRev,
                Percentage = Math.Round((double)walkInCount / totalResCount * 100, 1)
            }
        };

        // 10. Phân bổ phương thức thanh toán toàn chuỗi
        var totalPayCount = Math.Max(1, totalPaymentCount);
        var payList = new List<GroupPaymentDistributionDto>
        {
            new()
            {
                Method = "VNPay QR / Thẻ nội địa",
                Count = paymentCount(PaymentMethod.VNPay),
                Amount = paymentAmount(PaymentMethod.VNPay),
                Percentage = Math.Round((double)paymentCount(PaymentMethod.VNPay) / totalPayCount * 100, 1)
            },
            new()
            {
                Method = "Chuyển khoản (VietQR / Napas)",
                Count = paymentCount(PaymentMethod.BankTransfer),
                Amount = paymentAmount(PaymentMethod.BankTransfer),
                Percentage = Math.Round((double)paymentCount(PaymentMethod.BankTransfer) / totalPayCount * 100, 1)
            },
            new()
            {
                Method = "Tiền mặt tại quầy (Cash)",
                Count = paymentCount(PaymentMethod.Cash),
                Amount = paymentAmount(PaymentMethod.Cash),
                Percentage = Math.Round((double)paymentCount(PaymentMethod.Cash) / totalPayCount * 100, 1)
            },
            new()
            {
                Method = "Thẻ quốc tế (Visa/Mastercard)",
                Count = paymentCount(PaymentMethod.CreditCard),
                Amount = paymentAmount(PaymentMethod.CreditCard),
                Percentage = Math.Round((double)paymentCount(PaymentMethod.CreditCard) / totalPayCount * 100, 1)
            }
        };

        var result = new GroupAnalyticsDto
        {
            TenantId = tenantId.Value,
            FromDate = effectiveFrom.ToString("yyyy-MM-dd"),
            ToDate = effectiveTo.ToString("yyyy-MM-dd"),
            TotalProperties = properties.Count,
            TotalRooms = roomsByProperty.Values.Sum(capacity => capacity.ActiveRooms),
            TotalAvailableNights = totalPortfolioAvailableNights,
            TotalSoldNights = totalPortfolioSoldNights,
            TotalRevenue = totalPortfolioRevenue,
            AverageOccupancyRate = portfolioOccRate,
            PortfolioAdr = portfolioAdr,
            PortfolioRevPar = portfolioRevPar,
            TotalBookings = validReservations.Count,
            TotalGuests = totalPortfolioGuests,
            CancelledBookings = cancelledBookings,
            CancellationRate = cancellationRate,
            Properties = propertyMetrics,
            DailyTrends = dailyTrends,
            ChannelDistribution = channelList,
            PaymentDistribution = payList
        };

        return ApiResponse.Ok(result);
    }
}
