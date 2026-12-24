using System.Data.Common;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Subscriptions.Common;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.ServiceCatalog;

public sealed class CatalogHandler(IApplicationDbContext db, ICurrentUserContext user) :
    IRequestHandler<ListCatalogQuery, ApiResponse<CatalogDto[]>>,
    IRequestHandler<ListStockQuery, ApiResponse<StockDto[]>>,
    IRequestHandler<SaveCatalogCommand, ApiResponse<CatalogDto>>,
    IRequestHandler<AdjustCatalogStockCommand, ApiResponse<CatalogDto>>
{
    private bool Manager => user.StaffRole is StaffRole.Owner or StaffRole.Manager;

    private IQueryable<ServiceCatalogItem> Scoped(bool management)
    {
        user.EnsurePropertyContext();
        if (!user.IsAuthenticated || user.TenantId is not Guid tenant || tenant == Guid.Empty ||
            user.PropertyId is not Guid property || property == Guid.Empty ||
            (!Manager && (management || user.StaffRole != StaffRole.Receptionist)))
            throw new ForbiddenException("ERR_CATALOG_SCOPE", "Bạn cần chọn chi nhánh và có quyền sử dụng dịch vụ.");

        return db.ServiceCatalogItems.Where(x => x.TenantId == tenant && x.PropertyId == property);
    }

    private async Task<bool> Advanced(CancellationToken ct)
    {
        var plan = await SubscriptionCatalogHelper.GetTenantPlanAsync(db, user.TenantId!.Value, ct);
        return plan.Tier is (int)SubscriptionTier.Pro or (int)SubscriptionTier.Enterprise;
    }

    private static ForbiddenException Upgrade() =>
        new("ERR_CATALOG_PLAN", "Giá vốn và quản lý tồn kho yêu cầu gói Pro trở lên.");

    private static ConflictException Stale() =>
        new("ERR_CATALOG_VERSION", "Dịch vụ đã thay đổi. Vui lòng tải lại trước khi lưu.");

    private static ConflictException Duplicate() =>
        new("ERR_CATALOG_CODE", "Mã dịch vụ đã tồn tại, kể cả trong danh mục ngừng bán.");

    private static CatalogDto Map(ServiceCatalogItem x, bool management) =>
        new(x.Id, x.Code, x.Name, x.Unit, x.Category, x.UnitPrice, management ? x.UnitCost : null,
            x.ImageUrl, x.IsActive, management && x.TrackStock, management ? x.StockQuantity : 0,
            x.Version, x.UpdatedAtUtc);

    public async Task<ApiResponse<CatalogDto[]>> Handle(ListCatalogQuery request, CancellationToken ct)
    {
        var items = Scoped(request.IncludeInactive);
        var management = Manager && await Advanced(ct);
        // The sale picker only needs sellable items. Preserve existing stock controls after
        // a downgrade without exposing balances or unit costs to a cashier or Starter.
        var results = await items.AsNoTracking()
            .Where(x => request.IncludeInactive || (x.IsActive && (!x.TrackStock || x.StockQuantity >= 1m)))
            .OrderBy(x => x.Category).ThenBy(x => x.Name).ThenBy(x => x.Code)
            .Select(x => Map(x, management)).ToArrayAsync(ct);
        return ApiResponse.Ok(results);
    }

    public async Task<ApiResponse<StockDto[]>> Handle(ListStockQuery request, CancellationToken ct)
    {
        var items = Scoped(true);
        if (!await Advanced(ct)) throw Upgrade();
        if (!await items.AsNoTracking().AnyAsync(x => x.Id == request.Id, ct))
            throw new NotFoundException("Không tìm thấy dịch vụ.");

        var movements = await db.ServiceStockMovements.AsNoTracking()
            .Where(x => x.TenantId == user.TenantId && x.PropertyId == user.PropertyId &&
                x.ServiceCatalogItemId == request.Id)
            .OrderByDescending(x => x.CreatedAtUtc)
            .Select(x => new StockDto(x.QuantityDelta, x.BalanceAfter, x.Reason, x.CreatedAtUtc))
            .ToArrayAsync(ct);
        return ApiResponse.Ok(movements);
    }

    private static async Task<ServiceCatalogItem> Load(IQueryable<ServiceCatalogItem> items, Guid id, Guid? version, CancellationToken ct)
    {
        var item = await items.SingleOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new NotFoundException("Không tìm thấy dịch vụ.");
        if (item.Version != version) throw Stale();
        return item;
    }

    public async Task<ApiResponse<CatalogDto>> Handle(SaveCatalogCommand request, CancellationToken ct)
    {
        var items = Scoped(true);
        var input = request.Input;
        var advanced = await Advanced(ct);
        if (!advanced && (input.UnitCost.HasValue || input.TrackStock)) throw Upgrade();
        var item = request.Id is Guid id ? await Load(items, id, input.Version, ct)
            : new ServiceCatalogItem { Id = Guid.NewGuid(), TenantId = user.TenantId!.Value, PropertyId = user.PropertyId!.Value };
        var code = input.Code.Trim().ToUpperInvariant();
        if (request.Id.HasValue && item.Code != code)
            throw new BadRequestException("ERR_CATALOG_CODE", "Không thể đổi mã dịch vụ đã tạo.");
        if (await items.AsNoTracking().AnyAsync(x => x.Code == code && x.Id != item.Id, ct)) throw Duplicate();
        if (advanced && item.TrackStock && !input.TrackStock)
        {
            if (item.StockQuantity != 0)
                throw new ConflictException("ERR_CATALOG_BALANCE", "Cần đưa tồn kho về 0 trước khi tắt theo dõi.");
            var openStays = db.Reservations.AsNoTracking().Where(r => r.TenantId == item.TenantId &&
                r.PropertyId == item.PropertyId && r.Notes != null &&
                (r.Status == ReservationStatus.Confirmed || r.Status == ReservationStatus.CheckedIn))
                .Select(r => r.Notes);
            await foreach (var notes in openStays.AsAsyncEnumerable().WithCancellation(ct))
            {
                var snap = ReservationSnapshotHelper.TryDeserialize(notes);
                if (snap?.Breakdown?.Any(line => line?.CatalogItemId == item.Id && !line.IsVoided &&
                    line.FolioLineId is Guid lineId && snap.StockDebitedLines?.Contains(lineId) == true) == true)
                    throw new ConflictException("ERR_CATALOG_OPEN_SALE", "Còn đơn chưa kết thúc có thể cần hoàn kho dịch vụ này.");
            }
        }
        item.Code = code;
        item.Name = input.Name.Trim();
        item.Unit = input.Unit.Trim();
        item.Category = input.Category.Trim();
        item.UnitPrice = input.UnitPrice;
        item.ImageUrl = string.IsNullOrWhiteSpace(input.ImageUrl) ? null : input.ImageUrl.Trim();
        item.IsActive = input.IsActive;
        if (advanced)
        {
            item.UnitCost = input.UnitCost;
            item.TrackStock = input.TrackStock;
        }
        item.Version = Guid.NewGuid();
        item.UpdatedAtUtc = DateTime.UtcNow;
        if (!request.Id.HasValue) db.ServiceCatalogItems.Add(item);
        await Save(ct);
        return ApiResponse.Ok(Map(item, advanced));
    }

    public async Task<ApiResponse<CatalogDto>> Handle(AdjustCatalogStockCommand request, CancellationToken ct)
    {
        var items = Scoped(true);
        if (!await Advanced(ct)) throw Upgrade();
        var input = request.Input;
        var item = await Load(items, request.Id, input.Version, ct);
        if (!item.TrackStock || item.StockQuantity + input.QuantityDelta is < 0 or > 999999999999999.999m)
            throw new ConflictException("ERR_CATALOG_STOCK", "Chưa bật theo dõi tồn kho hoặc không đủ hàng.");
        db.ServiceStockMovements.Add(item.AdjustStock(input.QuantityDelta, input.Reason.Trim(), user.UserId, null));
        await Save(ct);
        return ApiResponse.Ok(Map(item, true));
    }

    private async Task Save(CancellationToken ct)
    {
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException) { throw Stale(); }
        catch (DbUpdateException ex) when (ex.InnerException is DbException { SqlState: "23505" }) { throw Duplicate(); }
    }
}
