using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Options;
using HotelSaas.Application.Payments.Commands.ProcessSepayWebhook;
using HotelSaas.Application.Public.Queries.GetGuestBookingByToken;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.Subscriptions.Commands.ConfirmSubscriptionPayment;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Persistence;
using HotelSaas.Infrastructure.Persistence.Interceptors;
using HotelSaas.Infrastructure.Services;
using HotelSaas.WebApi.Controllers;
using HotelSaas.WebApi.Middleware;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Npgsql;

namespace HotelSaas.Application.Tests.Infrastructure;

/// <summary>
/// Regression tests for Week 10 P0 backend fixes:
/// - BUG-W10-01: Empty DB cold-boot seeding with AuditSaveChangesInterceptor attached (while keeping tenant fail-closed checks).
/// - Invoice PDF QR + TaxCode fallback and walk-in confirmation-code lookup (while preserving Decision D21).
/// - BUG-W10-04: Official SuperAdmin Platform subscription payment confirm endpoint (preserving Group 4 tenant isolation).
/// - SePay webhook 401 non-secret diagnostic AuthFailureReason logging.
/// </summary>
[Collection("RealDatabaseTests")]
public sealed class Week10BackendP0RegressionTests
{
    private static string GetConnectionString()
    {
        var envConn = Environment.GetEnvironmentVariable("TEST_DB_CONNECTION");
        var port = Environment.GetEnvironmentVariable("TEST_POSTGRES_PORT") ?? "5435";
        var baseConn = !string.IsNullOrWhiteSpace(envConn)
            ? envConn
            : $"Host=localhost;Port={port};Database=hotel_saas_p1b01a_test;Username=postgres;Password=postgres;";
        return new NpgsqlConnectionStringBuilder(baseConn) { Pooling = false, PersistSecurityInfo = true }.ConnectionString;
    }

    [Fact]
    public async Task BugW1001_SeedDefaultRolesAndPermissions_OnEmptyDbWithAuditInterceptor_Succeeds_AndKeepsCustomRolesFailClosed()
    {
        var schema = $"test_bug_w10_01_{Guid.NewGuid():N}";
        await using var conn = new NpgsqlConnection(GetConnectionString());
        await conn.OpenAsync();
        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = $"CREATE SCHEMA IF NOT EXISTS \"{schema}\";";
            await cmd.ExecuteNonQueryAsync();
        }

        try
        {
            var tenantSvc = new StubTenantService { TenantId = null };
            var propSvc = new StubPropertyService();
            var userCtx = new CurrentUserContext(tenantSvc, propSvc);
            var connBuilder = new NpgsqlConnectionStringBuilder(GetConnectionString()) { SearchPath = schema };
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseNpgsql(connBuilder.ConnectionString)
                .AddInterceptors(
                    new TenantPropertySaveChangesInterceptor(tenantSvc, propSvc),
                    new AuditSaveChangesInterceptor(tenantSvc, propSvc, userCtx))
                .Options;

            await using var ctx = new ApplicationDbContext(options, tenantSvc, propSvc);
            await ctx.Database.MigrateAsync();

            // 1. Cold-boot seed on empty DB MUST succeed even with AuditSaveChangesInterceptor attached and TenantId == null
            await SeedData.SeedDefaultRolesAndPermissions(ctx, allowDevPlatformBootstrap: false, configuration: null);

            var systemRoles = await ctx.AccessRoles.IgnoreQueryFilters().Where(r => r.IsSystemRole).ToListAsync();
            Assert.Equal(5, systemRoles.Count);
            Assert.All(systemRoles, r => Assert.Null(r.TenantId));
            Assert.True(await ctx.SubscriptionPlans.IgnoreQueryFilters().CountAsync() >= 3);

            // 2. Fail-closed check: non-system AccessRole without TenantId MUST still throw ERR_TENANT_REQUIRED
            ctx.AccessRoles.Add(new AccessRole
            {
                Id = Guid.NewGuid(),
                Code = "CUSTOM_UNSCOPED",
                Name = "Unauthorized Custom Role",
                IsSystemRole = false,
                TenantId = null
            });

            var exCustom = await Assert.ThrowsAsync<ForbiddenException>(() => ctx.SaveChangesAsync());
            Assert.Equal("ERR_TENANT_REQUIRED", exCustom.ErrorCode);
            ctx.ChangeTracker.Clear();

            // 3. Fail-closed check: authenticated non-SuperAdmin user modifying a system role without TenantId MUST still throw
            userCtx.SetUser(Guid.NewGuid(), "staff@example.com", GlobalUserRole.TenantStaff);
            var existingSystemRole = await ctx.AccessRoles.IgnoreQueryFilters().FirstAsync(r => r.IsSystemRole);
            existingSystemRole.Description = "Tampered description";

            var exTamper = await Assert.ThrowsAsync<ForbiddenException>(() => ctx.SaveChangesAsync());
            Assert.Equal("ERR_TENANT_REQUIRED", exTamper.ErrorCode);
        }
        finally
        {
            await using var cleanupConn = new NpgsqlConnection(GetConnectionString());
            await cleanupConn.OpenAsync();
            await using var dropCmd = cleanupConn.CreateCommand();
            dropCmd.CommandText = $"DROP SCHEMA IF EXISTS \"{schema}\" CASCADE;";
            await dropCmd.ExecuteNonQueryAsync();
        }
    }

    [Fact]
    public async Task WalkInBookingLookupByCode_AndInvoicePdfQrAndTaxFallback_WorkEndToEnd_WhilePreservingDecisionD21()
    {
        var schema = $"test_walkin_qr_{Guid.NewGuid():N}";
        await using var conn = new NpgsqlConnection(GetConnectionString());
        await conn.OpenAsync();
        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = $"CREATE SCHEMA IF NOT EXISTS \"{schema}\";";
            await cmd.ExecuteNonQueryAsync();
        }

        try
        {
            var tenantId = Guid.NewGuid();
            var propertyId = Guid.NewGuid();
            var tenantSvc = new StubTenantService { TenantId = tenantId };
            var propSvc = new StubPropertyService { PropertyId = propertyId, IsTenantWide = true };
            var connBuilder = new NpgsqlConnectionStringBuilder(GetConnectionString()) { SearchPath = schema };
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseNpgsql(connBuilder.ConnectionString)
                .Options;

            await using var ctx = new ApplicationDbContext(options, tenantSvc, propSvc);
            await ctx.Database.MigrateAsync();

            var tenant = new Tenant { Id = tenantId, Code = "T-QR", Name = "Hoi An Group", Slug = $"qr-{Guid.NewGuid():N}", Status = TenantStatus.Active };
            var prop = new Property
            {
                Id = propertyId,
                TenantId = tenantId,
                Code = "P-QR",
                Name = "Anantara Hoi An Resort",
                Slug = $"anantara-{Guid.NewGuid():N}",
                Address = "01 Pham Hong Thai, Hoi An",
                Status = PropertyStatus.Active
            };
            var roomType = new RoomType { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = propertyId, Code = "GV", Name = "Garden View", BasePrice = 1_040_000m, MaxOccupancy = 2 };
            var room = new Room { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = propertyId, RoomTypeId = roomType.Id, RoomNumber = "101", Floor = 1, Status = RoomStatus.Clean };

            var walkInSnapshot = new ReservationSnapshot
            {
                RentalType = RentalType.Daily,
                StartAtUtc = new DateTime(2026, 12, 11, 7, 0, 0, DateTimeKind.Utc),
                EndAtUtc = new DateTime(2026, 12, 12, 5, 0, 0, DateTimeKind.Utc),
                RoomTypeId = roomType.Id,
                RoomTypeName = roomType.Name,
                TotalAmount = 1_040_000m,
                LookupToken = null,
                TokenExpiresAtUtc = null
            };
            var walkInReservation = new Reservation
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                PropertyId = propertyId,
                RoomId = room.Id,
                ConfirmationCode = "RES-65KMN7",
                GuestName = "Nguyen Van Walkin",
                GuestEmail = "walkin@example.com",
                GuestPhone = "0901234567",
                CheckInDate = new DateOnly(2026, 12, 11),
                CheckOutDate = new DateOnly(2026, 12, 12),
                NumberOfGuests = 2,
                TotalAmount = 1_040_000m,
                Status = ReservationStatus.CheckedIn,
                SmartLockPin = "654321",
                SmartLockStatus = "Active",
                Notes = ReservationSnapshotHelper.Serialize(walkInSnapshot)
            };
            var invoice = new Invoice
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                ReservationId = walkInReservation.Id,
                InvoiceNumber = "INV-20261211-RES-65KMN7",
                IssuedAtUtc = new DateTime(2026, 12, 11, 10, 0, 0, DateTimeKind.Utc),
                GuestName = walkInReservation.GuestName,
                PropertyName = prop.Name,
                PropertyAddress = prop.Address,
                PropertyTaxCode = null, // Simulates existing DB invoice without PropertyTaxCode
                Subtotal = 1_040_000m,
                GrandTotal = 1_040_000m,
                PaidAmount = 1_040_000m,
                Balance = 0m,
                Status = InvoiceStatus.Issued,
                InvoiceItems = [new InvoiceItem { Id = Guid.NewGuid(), Description = "Garden View", Quantity = 1, UnitPrice = 1_040_000m, Amount = 1_040_000m, SortOrder = 1 }]
            };
            var printConfig = new PrintTemplateConfig
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                PropertyId = null,
                TaxNumber = "0318928374",
                HeaderCompanyName = prop.Name
            };

            // Also seed an online booking with LookupToken but missing TTL to verify Decision D21 stays fail-closed
            var brokenOnlineSnapshot = new ReservationSnapshot
            {
                RentalType = RentalType.Daily,
                StartAtUtc = DateTime.UtcNow,
                EndAtUtc = DateTime.UtcNow.AddDays(1),
                RoomTypeId = roomType.Id,
                RoomTypeName = roomType.Name,
                TotalAmount = 1_000_000m,
                LookupToken = "tok-missing-ttl-999",
                TokenExpiresAtUtc = null
            };
            var brokenOnlineReservation = new Reservation
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                PropertyId = propertyId,
                RoomId = room.Id,
                ConfirmationCode = "RES-NOTTL1",
                GuestName = "Online No Ttl",
                GuestEmail = "nottl@example.com",
                CheckInDate = new DateOnly(2026, 12, 14),
                CheckOutDate = new DateOnly(2026, 12, 15),
                TotalAmount = 1_000_000m,
                Status = ReservationStatus.Confirmed,
                Notes = ReservationSnapshotHelper.Serialize(brokenOnlineSnapshot)
            };

            ctx.Tenants.Add(tenant);
            ctx.Properties.Add(prop);
            ctx.RoomTypes.Add(roomType);
            ctx.Rooms.Add(room);
            ctx.Reservations.AddRange(walkInReservation, brokenOnlineReservation);
            ctx.Invoices.Add(invoice);
            ctx.PrintTemplateConfigs.Add(printConfig);
            await ctx.SaveChangesAsync();

            // 1. Walk-in lookup by confirmation code works with masked PII and NEVER leaks SmartLockPin
            var lookupHandler = new GetGuestBookingByTokenQueryHandler(ctx);
            var walkInDto = await lookupHandler.Handle(new GetGuestBookingByTokenQuery("RES-65KMN7"), CancellationToken.None);
            Assert.Equal("RES-65KMN7", walkInDto.ConfirmationCode);
            Assert.Null(walkInDto.SmartLockPin);
            Assert.DoesNotContain("walkin@example.com", walkInDto.MaskedGuestEmail, StringComparison.OrdinalIgnoreCase);

            // 2. Decision D21: Online booking with LookupToken + null TokenExpiresAtUtc still fails closed
            await Assert.ThrowsAsync<NotFoundException>(() =>
                lookupHandler.Handle(new GetGuestBookingByTokenQuery("tok-missing-ttl-999"), CancellationToken.None));
            await Assert.ThrowsAsync<NotFoundException>(() =>
                lookupHandler.Handle(new GetGuestBookingByTokenQuery("RES-NOTTL1"), CancellationToken.None));

            // 3. ExportInvoicePdfAsync renders QR image for walk-in booking even when LookupToken is null
            var userCtx = new CurrentUserContext(tenantSvc, propSvc);
            userCtx.SetUser(Guid.NewGuid(), "owner@example.com", GlobalUserRole.TenantStaff);
            userCtx.SetMembershipContext(tenantId, TenantStatus.Active, propertyId, PropertyStatus.Active, StaffRole.Owner, null, isTenantWide: true);

            var exportService = new ReportExportService(ctx, userCtx, Options.Create(new PlatformLegalOptions { TaxCode = "0318889999" }));
            var pdfBytes = await exportService.ExportInvoicePdfAsync(walkInReservation.Id, CancellationToken.None);

            Assert.NotNull(pdfBytes);
            Assert.StartsWith("%PDF", System.Text.Encoding.ASCII.GetString(pdfBytes!, 0, 4));
            Assert.Contains("/Subtype /Image", System.Text.Encoding.Latin1.GetString(pdfBytes!));
        }
        finally
        {
            await using var cleanupConn = new NpgsqlConnection(GetConnectionString());
            await cleanupConn.OpenAsync();
            await using var dropCmd = cleanupConn.CreateCommand();
            dropCmd.CommandText = $"DROP SCHEMA IF EXISTS \"{schema}\" CASCADE;";
            await dropCmd.ExecuteNonQueryAsync();
        }
    }

    [Fact]
    public async Task BugW1004_PlatformTenantsController_ConfirmSubscriptionPayment_UpgradesTenantAsSuperAdmin()
    {
        var schema = $"test_bug_w10_04_{Guid.NewGuid():N}";
        await using var conn = new NpgsqlConnection(GetConnectionString());
        await conn.OpenAsync();
        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = $"CREATE SCHEMA IF NOT EXISTS \"{schema}\";";
            await cmd.ExecuteNonQueryAsync();
        }

        try
        {
            var tenantId = Guid.NewGuid();
            var superAdminId = Guid.NewGuid();
            var tenantSvc = new StubTenantService { TenantId = null };
            var propSvc = new StubPropertyService();
            var userCtx = new CurrentUserContext(tenantSvc, propSvc);
            userCtx.SetUser(superAdminId, "superadmin@hotelsaas.platform", GlobalUserRole.SuperAdmin);

            var connBuilder = new NpgsqlConnectionStringBuilder(GetConnectionString()) { SearchPath = schema };
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseNpgsql(connBuilder.ConnectionString)
                .AddInterceptors(
                    new TenantPropertySaveChangesInterceptor(tenantSvc, propSvc),
                    new AuditSaveChangesInterceptor(tenantSvc, propSvc, userCtx))
                .Options;

            await using var ctx = new ApplicationDbContext(options, tenantSvc, propSvc);
            await ctx.Database.MigrateAsync();
            await SeedData.SeedDefaultRolesAndPermissions(ctx, allowDevPlatformBootstrap: false);

            var tenant = new Tenant
            {
                Id = tenantId,
                Code = "T-SUB",
                Name = "Starter Hotel",
                Slug = $"sub-{Guid.NewGuid():N}",
                Status = TenantStatus.Active,
                SubscriptionTier = SubscriptionTier.Basic
            };
            var sub = new Subscription
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                Tier = SubscriptionTier.Basic,
                BillingCycle = BillingCycle.Monthly,
                Status = SubscriptionStatus.Active,
                PricePerCycle = 299_000m,
                CurrentPeriodStartUtc = DateTime.UtcNow.AddDays(-5),
                CurrentPeriodEndUtc = DateTime.UtcNow.AddDays(25)
            };
            var pendingPayment = new SubscriptionPayment
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                SubscriptionId = sub.Id,
                Amount = 6_990_000m,
                Method = PaymentMethod.VNPay,
                Status = PaymentStatus.Pending,
                TransactionRef = $"SUB_2_1_{Guid.NewGuid():N}"[..24],
                InvoiceNumber = "SUB-PRO-ANNUAL-001"
            };

            tenantSvc.TenantId = tenantId;
            ctx.Tenants.Add(tenant);
            ctx.Subscriptions.Add(sub);
            ctx.SubscriptionPayments.Add(pendingPayment);
            await ctx.SaveChangesAsync();

            // Simulate Group 2 /api/platform/subscriptions/payments/{id}/confirm where SuperAdmin has NO ambient TenantId
            tenantSvc.TenantId = null;

            // Verify controller attribute contract (Group 2 /api/platform + SuperAdmin only)
            var controllerType = typeof(PlatformTenantsController);
            var authorizeAttr = controllerType.GetCustomAttributes(typeof(AuthorizeAttribute), inherit: true)
                .Cast<AuthorizeAttribute>()
                .Single();
            Assert.Equal("SuperAdmin", authorizeAttr.Roles);

            var handler = new ConfirmSubscriptionPaymentCommandHandler(ctx, tenantSvc, userCtx);
            var controller = new PlatformTenantsController(new DirectSender(handler));
            var actionResult = await controller.ConfirmSubscriptionPayment(
                pendingPayment.Id,
                new PlatformConfirmSubscriptionPaymentRequest("MANUAL-ADMIN-001"),
                CancellationToken.None);

            var ok = Assert.IsType<OkObjectResult>(actionResult);
            var dto = Assert.IsType<HotelSaas.Application.Subscriptions.DTOs.ConfirmSubscriptionPaymentResultDto>(ok.Value);
            Assert.Equal((int)SubscriptionTier.Pro, dto.NewTier);
            Assert.Equal("Completed", dto.PaymentStatus);

            var updatedTenant = await ctx.Tenants.IgnoreQueryFilters().AsNoTracking().FirstAsync(t => t.Id == tenantId);
            Assert.Equal(SubscriptionTier.Pro, updatedTenant.SubscriptionTier);
        }
        finally
        {
            await using var cleanupConn = new NpgsqlConnection(GetConnectionString());
            await cleanupConn.OpenAsync();
            await using var dropCmd = cleanupConn.CreateCommand();
            dropCmd.CommandText = $"DROP SCHEMA IF EXISTS \"{schema}\" CASCADE;";
            await dropCmd.ExecuteNonQueryAsync();
        }
    }

    [Theory]
    [InlineData(null, "missing_auth_header", null)]
    [InlineData("Bearer synthetic-bearer-secret-999", "invalid_auth_scheme:Bearer", "synthetic-bearer-secret-999")]
    [InlineData("Apikey ", "empty_api_key", null)]
    [InlineData("Apikey synthetic-wrong-key-999", "api_key_mismatch", "synthetic-wrong-key-999")]
    public async Task SepayWebhook_Unauthorized_LogsDiagnosticReasonWithoutLeakingSecrets(
        string? authorizationHeader,
        string expectedReason,
        string? forbiddenSecretInLogs)
    {
        var logger = new CapturingLogger<WebhooksController>();
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Payment:Sepay:ApiKey"] = "synthetic-configured-platform-key-123456"
            })
            .Build();

        var controller = new WebhooksController(
            new UnauthorizedWebhookSender(),
            config,
            new StubHostEnvironment("Staging"),
            logger);

        var httpContext = new DefaultHttpContext();
        if (authorizationHeader != null)
        {
            httpContext.Request.Headers["Authorization"] = authorizationHeader;
        }
        controller.ControllerContext = new ControllerContext { HttpContext = httpContext };

        var result = await controller.HandleSepayWebhook(
            new SepayWebhookPayload { Id = 12345, TransferType = "in", TransferAmount = 2000m, Content = "unrelated transfer" },
            propertyId: null,
            CancellationToken.None);

        Assert.IsType<UnauthorizedObjectResult>(result);
        var warningLogs = logger.Entries.Where(e => e.Level == LogLevel.Warning).ToList();
        Assert.NotEmpty(warningLogs);
        Assert.Contains(warningLogs, e => e.Message.Contains($"Reason={expectedReason}", StringComparison.Ordinal));
        Assert.Contains(warningLogs, e => e.Message.Contains("GlobalKeyConfigured=True", StringComparison.Ordinal));
        Assert.DoesNotContain(logger.Entries, e => e.Message.Contains("synthetic-configured-platform-key-123456", StringComparison.Ordinal));
        if (forbiddenSecretInLogs != null)
        {
            Assert.DoesNotContain(logger.Entries, e => e.Message.Contains(forbiddenSecretInLogs, StringComparison.Ordinal));
        }
    }

    private sealed class StubTenantService : ICurrentTenantService
    {
        public Guid? TenantId { get; set; }
    }

    private sealed class StubPropertyService : ICurrentPropertyService
    {
        public Guid? PropertyId { get; set; }
        public bool IsTenantWide { get; set; } = true;
        public IReadOnlyList<Guid> ExcludedPropertyIds { get; set; } = Array.Empty<Guid>();
        public Guid? HeaderPropertyId { get; set; }
        public Guid? TokenPropertyId { get; set; }
    }

    private sealed class StubHostEnvironment(string environmentName) : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = environmentName;
        public string ApplicationName { get; set; } = "HotelSaas.Tests";
        public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    private sealed class CapturingLogger<T> : ILogger<T>
    {
        public List<(LogLevel Level, string Message)> Entries { get; } = [];
        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
        public bool IsEnabled(LogLevel logLevel) => true;
        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
            => Entries.Add((logLevel, formatter(state, exception)));
    }

    private sealed class DirectSender(ConfirmSubscriptionPaymentCommandHandler handler) : ISender
    {
        public Task<TResponse> Send<TResponse>(IRequest<TResponse> request, CancellationToken cancellationToken = default)
        {
            if (request is ConfirmSubscriptionPaymentCommand cmd)
            {
                return (Task<TResponse>)(object)handler.Handle(cmd, cancellationToken);
            }
            throw new NotSupportedException();
        }

        public Task Send<TRequest>(TRequest request, CancellationToken cancellationToken = default) where TRequest : IRequest
            => throw new NotSupportedException();

        public Task<object?> Send(object request, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();

        public IAsyncEnumerable<TResponse> CreateStream<TResponse>(IStreamRequest<TResponse> request, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();

        public IAsyncEnumerable<object?> CreateStream(object request, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();
    }

    private sealed class UnauthorizedWebhookSender : ISender
    {
        public Task<TResponse> Send<TResponse>(IRequest<TResponse> request, CancellationToken cancellationToken = default)
        {
            if (request is ProcessSepayWebhookCommand)
            {
                return Task.FromResult((TResponse)(object)new ProcessSepayWebhookResult("unauthorized", "Invalid key"));
            }
            throw new NotSupportedException();
        }

        public Task Send<TRequest>(TRequest request, CancellationToken cancellationToken = default) where TRequest : IRequest
            => throw new NotSupportedException();

        public Task<object?> Send(object request, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();

        public IAsyncEnumerable<TResponse> CreateStream<TResponse>(IStreamRequest<TResponse> request, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();

        public IAsyncEnumerable<object?> CreateStream(object request, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();
    }
}
