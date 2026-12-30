using System.Linq.Expressions;
using System.Reflection;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Invoices.Commands.SendInvoiceEmail;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.Extensions.Logging.Abstractions;

namespace HotelSaas.Application.Tests.Invoices;

/// <summary>
/// Unit tests covering authorization, recipient fallback, PDF resilience, and SMTP outcome
/// branches of <see cref="SendInvoiceEmailCommandHandler"/>.
/// </summary>
public sealed class SendInvoiceEmailBranchTests
{
    private readonly Guid _tenantId = Guid.NewGuid();
    private readonly Guid _propertyId = Guid.NewGuid();
    private readonly Guid _otherPropertyId = Guid.NewGuid();
    private readonly Guid _guestUserId = Guid.NewGuid();
    private readonly CurrentTenantService _tenant = new();
    private readonly CurrentPropertyService _property = new();
    private readonly CurrentUserContext _user;
    private readonly IApplicationDbContext _db = DispatchProxy.Create<IApplicationDbContext, InvoiceDbProxy>();
    private readonly StubEmailService _email = new();
    private readonly StubReportExportService _export = new();

    private InvoiceDbProxy Data => (InvoiceDbProxy)_db;

    public SendInvoiceEmailBranchTests()
    {
        _tenant.TenantId = _tenantId;
        _property.PropertyId = _propertyId;
        _user = new CurrentUserContext(_tenant, _property);
        _user.SetUser(Guid.NewGuid(), "cashier@luxestay.test", GlobalUserRole.TenantStaff);
        _user.SetMembershipContext(_tenantId, TenantStatus.Active, _propertyId, PropertyStatus.Active,
            StaffRole.Receptionist, Guid.NewGuid(), isTenantWide: false);
    }

    private SendInvoiceEmailCommandHandler CreateHandler(bool includeExport = true)
        => new(
            _db,
            _user,
            _email,
            includeExport ? _export : null,
            NullLogger<SendInvoiceEmailCommandHandler>.Instance);

    private (Reservation Reservation, Invoice Invoice) SeedStayAndInvoice(
        Guid? propertyId = null,
        string? guestEmail = "guest@luxestay.test",
        string? buyerEmail = "accounting@corp.test",
        string? buyerCompanyName = "Cong ty TNHH ABC",
        decimal totalAmount = 2_000_000m,
        decimal invoicePaidAmount = 500_000m)
    {
        var pid = propertyId ?? _propertyId;
        var prop = new Property { Id = pid, TenantId = _tenantId, Name = "LuxeStay District 1" };
        var res = new Reservation
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            PropertyId = pid,
            Property = prop,
            ConfirmationCode = "LX-2026-001",
            GuestUserId = _guestUserId,
            GuestName = "Nguyen Van Khach",
            GuestEmail = guestEmail ?? string.Empty,
            TotalAmount = totalAmount,
            Status = ReservationStatus.CheckedOut
        };
        var inv = new Invoice
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            ReservationId = res.Id,
            InvoiceNumber = "INV-20261230-001",
            PropertyName = "LuxeStay Saigon Central",
            GuestName = res.GuestName,
            GuestEmail = guestEmail,
            BuyerEmail = buyerEmail,
            BuyerCompanyName = buyerCompanyName,
            GrandTotal = totalAmount,
            PaidAmount = invoicePaidAmount,
            Status = InvoiceStatus.Issued,
            IssuedAtUtc = DateTime.UtcNow
        };
        Data.Reservations.Add(res);
        Data.Invoices.Add(inv);
        return (res, inv);
    }

    [Fact]
    public async Task Handle_UnauthenticatedUser_ThrowsForbiddenUnauthorized()
    {
        var anon = new CurrentUserContext(new CurrentTenantService(), new CurrentPropertyService());
        var handler = new SendInvoiceEmailCommandHandler(_db, anon, _email);

        var ex = await Assert.ThrowsAsync<ForbiddenException>(() =>
            handler.Handle(new SendInvoiceEmailCommand(ReservationId: Guid.NewGuid()), default));

        Assert.Equal("ERR_UNAUTHORIZED", ex.ErrorCode);
        Assert.Equal(0, _email.SendCount);
    }

    [Fact]
    public async Task Handle_NeitherInvoiceNorReservationId_ThrowsBadRequestTargetRequired()
    {
        var handler = CreateHandler();

        var ex = await Assert.ThrowsAsync<BadRequestException>(() =>
            handler.Handle(new SendInvoiceEmailCommand(InvoiceId: Guid.Empty, ReservationId: null), default));

        Assert.Equal("ERR_INVOICE_TARGET_REQUIRED", ex.ErrorCode);
    }

    [Theory]
    [InlineData(null, null, null)]
    [InlineData("   ", "not-an-email", null)]
    [InlineData(null, "   ", "bad-address")]
    public async Task Handle_MissingOrInvalidRecipientEmail_ThrowsBadRequestInvalidEmail(
        string? explicitEmail, string? buyerEmail, string? guestEmail)
    {
        var (res, _) = SeedStayAndInvoice(guestEmail: guestEmail, buyerEmail: buyerEmail);
        var handler = CreateHandler();

        var ex = await Assert.ThrowsAsync<BadRequestException>(() =>
            handler.Handle(new SendInvoiceEmailCommand(ReservationId: res.Id, RecipientEmail: explicitEmail), default));

        Assert.Equal("ERR_INVALID_EMAIL", ex.ErrorCode);
        Assert.Equal(0, _email.SendCount);
    }

    [Fact]
    public async Task Handle_StaffByInvoiceId_UsesExplicitRecipient_AttachesPdf_AndSumsCompletedReceipts()
    {
        var (res, inv) = SeedStayAndInvoice(totalAmount: 2_500_000m, invoicePaidAmount: 100_000m);
        Data.Payments.Add(new Payment
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            PropertyId = _propertyId,
            ReservationId = res.Id,
            Amount = 1_800_000m,
            Method = PaymentMethod.BankTransfer,
            Status = PaymentStatus.Completed,
            TransactionRef = "SEPAY-001"
        });
        _export.PdfToReturn = [0x25, 0x50, 0x44, 0x46];
        _email.ReturnSent = true;

        var result = await CreateHandler().Handle(
            new SendInvoiceEmailCommand(InvoiceId: inv.Id, RecipientEmail: "  override@guest.test  "), default);

        Assert.True(result.Sent);
        Assert.True(result.HasPdfAttachment);
        Assert.Equal("override@guest.test", result.RecipientEmail);
        Assert.Equal(inv.InvoiceNumber, result.InvoiceNumber);
        Assert.Contains(inv.InvoiceNumber, result.Message);
        Assert.Equal("Cong ty TNHH ABC", _email.LastRecipientName);
        Assert.Equal("LuxeStay Saigon Central", _email.LastPropertyName);
        Assert.Equal(1_800_000m, _email.LastPaidAmount);
        Assert.Equal(700_000m, _email.LastBalance);
    }

    [Fact]
    public async Task Handle_PdfGeneratorThrowsAndSmtpDisabled_FallsBackGracefullyWithoutPdf()
    {
        var (res, _) = SeedStayAndInvoice(buyerEmail: null, buyerCompanyName: null, totalAmount: 1_200_000m, invoicePaidAmount: 1_200_000m);
        Data.Invoices.Clear(); // Force FOLIO-{code} fallback without formal Invoice row
        _export.ThrowOnExport = true;
        _email.ReturnSent = false;

        var result = await CreateHandler().Handle(
            new SendInvoiceEmailCommand(ReservationId: res.Id), default);

        Assert.False(result.Sent);
        Assert.False(result.HasPdfAttachment);
        Assert.Equal($"FOLIO-{res.ConfirmationCode}", result.InvoiceNumber);
        Assert.Equal("guest@luxestay.test", result.RecipientEmail);
        Assert.Equal("Nguyen Van Khach", _email.LastRecipientName);
        Assert.Equal("LuxeStay District 1", _email.LastPropertyName);
        Assert.Equal(0m, _email.LastPaidAmount);
        Assert.Equal(1_200_000m, _email.LastBalance);
        Assert.Contains("SMTP", result.Message);
    }

    [Fact]
    public async Task Handle_StaffByInvoiceId_CrossBranchInvoice_ThrowsNotFound()
    {
        var (_, foreignBranchInvoice) = SeedStayAndInvoice(propertyId: _otherPropertyId);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() =>
            CreateHandler().Handle(new SendInvoiceEmailCommand(InvoiceId: foreignBranchInvoice.Id), default));

        Assert.Equal("ERR_NOT_FOUND", ex.ErrorCode);
    }

    [Fact]
    public async Task Handle_StaffMissingInvoiceOrReservation_ThrowsNotFound()
    {
        var exInv = await Assert.ThrowsAsync<NotFoundException>(() =>
            CreateHandler().Handle(new SendInvoiceEmailCommand(InvoiceId: Guid.NewGuid()), default));
        Assert.Equal("ERR_NOT_FOUND", exInv.ErrorCode);

        var exRes = await Assert.ThrowsAsync<NotFoundException>(() =>
            CreateHandler().Handle(new SendInvoiceEmailCommand(ReservationId: Guid.NewGuid()), default));
        Assert.Equal("ERR_NOT_FOUND", exRes.ErrorCode);
    }

    [Fact]
    public async Task Handle_CustomerRole_AuthorizesByUserIdOrEmail_AndDeniesOtherCustomer()
    {
        var (res, inv) = SeedStayAndInvoice(guestEmail: "owner.guest@luxestay.test", buyerEmail: "buyer@corp.test", invoicePaidAmount: 2_000_000m);
        _email.ReturnSent = true;

        // 1. Authorized by matching GuestUserId via InvoiceId
        _user.SetUser(_guestUserId, "different@luxestay.test", GlobalUserRole.Customer);
        var byUserId = await CreateHandler(includeExport: false).Handle(
            new SendInvoiceEmailCommand(InvoiceId: inv.Id), default);
        Assert.True(byUserId.Sent);
        Assert.False(byUserId.HasPdfAttachment);
        Assert.Equal("buyer@corp.test", byUserId.RecipientEmail);
        Assert.Equal(2_000_000m, _email.LastPaidAmount);
        Assert.Equal(0m, _email.LastBalance);

        // 2. Authorized by matching case-insensitive GuestEmail via ReservationId (auto-resolves latest Issued invoice)
        _user.SetUser(Guid.NewGuid(), "OWNER.GUEST@LUXESTAY.TEST", GlobalUserRole.Customer);
        var byEmail = await CreateHandler(includeExport: false).Handle(
            new SendInvoiceEmailCommand(ReservationId: res.Id), default);
        Assert.True(byEmail.Sent);
        Assert.Equal(inv.InvoiceNumber, byEmail.InvoiceNumber);

        // 3. Another customer denied with ERR_INVOICE_FORBIDDEN
        _user.SetUser(Guid.NewGuid(), "intruder@luxestay.test", GlobalUserRole.Customer);
        var forbidden = await Assert.ThrowsAsync<ForbiddenException>(() =>
            CreateHandler().Handle(new SendInvoiceEmailCommand(ReservationId: res.Id), default));
        Assert.Equal("ERR_INVOICE_FORBIDDEN", forbidden.ErrorCode);
    }

    [Fact]
    public async Task Handle_CustomerRole_MissingInvoiceOrReservation_ThrowsNotFound()
    {
        _user.SetUser(_guestUserId, "guest@luxestay.test", GlobalUserRole.Customer);

        var missingInv = await Assert.ThrowsAsync<NotFoundException>(() =>
            CreateHandler().Handle(new SendInvoiceEmailCommand(InvoiceId: Guid.NewGuid()), default));
        Assert.Equal("ERR_NOT_FOUND", missingInv.ErrorCode);

        var missingRes = await Assert.ThrowsAsync<NotFoundException>(() =>
            CreateHandler().Handle(new SendInvoiceEmailCommand(ReservationId: Guid.NewGuid()), default));
        Assert.Equal("ERR_NOT_FOUND", missingRes.ErrorCode);
    }

    private sealed class StubEmailService : IEmailService
    {
        public bool ReturnSent { get; set; } = true;
        public int SendCount { get; private set; }
        public string? LastRecipientName { get; private set; }
        public string? LastPropertyName { get; private set; }
        public decimal LastPaidAmount { get; private set; }
        public decimal LastBalance { get; private set; }

        public Task<bool> SendVerificationEmailAsync(string targetEmail, string customerName, string verificationUrl, long expiresInMinutes = 30, CancellationToken cancellationToken = default)
            => Task.FromResult(true);

        public Task<bool> SendWelcomeEmailAsync(string targetEmail, string customerName, CancellationToken cancellationToken = default)
            => Task.FromResult(true);

        public Task<bool> SendInvoiceEmailAsync(
            string targetEmail, string recipientName, string invoiceNumber, string confirmationCode,
            string propertyName, decimal grandTotal, decimal paidAmount, decimal balance,
            byte[]? pdfAttachment = null, string? pdfFileName = null, CancellationToken cancellationToken = default)
        {
            SendCount++;
            LastRecipientName = recipientName;
            LastPropertyName = propertyName;
            LastPaidAmount = paidAmount;
            LastBalance = balance;
            return Task.FromResult(ReturnSent);
        }
    }

    private sealed class StubReportExportService : IReportExportService
    {
        public byte[]? PdfToReturn { get; set; }
        public bool ThrowOnExport { get; set; }

        public Task<byte[]> ExportReservationsExcelAsync(DateOnly fromDate, DateOnly toDate, Guid? propertyId, Guid? roomTypeId, CancellationToken cancellationToken)
            => Task.FromResult(Array.Empty<byte>());

        public Task<byte[]> ExportRevenuePdfAsync(DateOnly fromDate, DateOnly toDate, Guid? propertyId, Guid? roomTypeId, CancellationToken cancellationToken)
            => Task.FromResult(Array.Empty<byte>());

        public Task<byte[]?> ExportInvoicePdfAsync(Guid reservationId, CancellationToken cancellationToken)
        {
            if (ThrowOnExport)
                throw new InvalidOperationException("PDF engine unavailable");
            return Task.FromResult(PdfToReturn);
        }
    }

    public class InvoiceDbProxy : DispatchProxy
    {
        public List<Reservation> Reservations { get; } = [];
        public List<Invoice> Invoices { get; } = [];
        public List<Payment> Payments { get; } = [];

        protected override object? Invoke(MethodInfo? method, object?[]? args)
            => method?.Name switch
            {
                "get_Reservations" => new AsyncSet<Reservation>(Reservations),
                "get_Invoices" => new AsyncSet<Invoice>(Invoices),
                "get_Payments" => new AsyncSet<Payment>(Payments),
                _ => throw new NotSupportedException(method?.Name)
            };
    }

    private sealed class AsyncSet<T>(List<T> data) : DbSet<T>, IQueryable<T>, IAsyncEnumerable<T> where T : class
    {
        private readonly IQueryable<T> _query = data.AsQueryable();
        public override Microsoft.EntityFrameworkCore.Metadata.IEntityType EntityType => null!;
        Type IQueryable.ElementType => typeof(T);
        Expression IQueryable.Expression => _query.Expression;
        IQueryProvider IQueryable.Provider => new AsyncProvider(_query.Provider);
        IEnumerator<T> IEnumerable<T>.GetEnumerator() => data.GetEnumerator();
        System.Collections.IEnumerator System.Collections.IEnumerable.GetEnumerator() => data.GetEnumerator();
        public override IAsyncEnumerator<T> GetAsyncEnumerator(CancellationToken cancellationToken = default)
            => data.ToAsyncEnumerable().GetAsyncEnumerator(cancellationToken);
    }

    private sealed class AsyncProvider(IQueryProvider source) : IAsyncQueryProvider
    {
        public IQueryable CreateQuery(Expression expression) => throw new NotSupportedException();
        public IQueryable<T> CreateQuery<T>(Expression expression) => new AsyncQuery<T>(expression, this);
        public object? Execute(Expression expression) => source.Execute(Strip(expression));
        public TResult Execute<TResult>(Expression expression) => source.Execute<TResult>(Strip(expression));
        public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken = default)
        {
            var expected = typeof(TResult).GetGenericArguments()[0];
            var result = typeof(IQueryProvider).GetMethod(nameof(IQueryProvider.Execute), 1, [typeof(Expression)])!
                .MakeGenericMethod(expected)
                .Invoke(source, [Strip(expression)]);
            return (TResult)typeof(Task).GetMethod(nameof(Task.FromResult))!
                .MakeGenericMethod(expected)
                .Invoke(null, [result])!;
        }

        private static Expression Strip(Expression expr) => new EfStripVisitor().Visit(expr);
    }

    private sealed class AsyncQuery<T>(Expression expression, IQueryProvider provider) : IOrderedQueryable<T>, IAsyncEnumerable<T>
    {
        public Type ElementType => typeof(T);
        public Expression Expression => expression;
        public IQueryProvider Provider => provider;
        public IEnumerator<T> GetEnumerator() => provider.Execute<IEnumerable<T>>(expression).GetEnumerator();
        System.Collections.IEnumerator System.Collections.IEnumerable.GetEnumerator() => GetEnumerator();
        public IAsyncEnumerator<T> GetAsyncEnumerator(CancellationToken cancellationToken = default)
            => provider.Execute<IEnumerable<T>>(expression).ToAsyncEnumerable().GetAsyncEnumerator(cancellationToken);
    }

    private sealed class EfStripVisitor : ExpressionVisitor
    {
        protected override Expression VisitMethodCall(MethodCallExpression node)
            => node.Method.Name is "IgnoreQueryFilters" or "AsNoTracking" or "Include" or "ThenInclude"
                ? Visit(node.Arguments[0])
                : base.VisitMethodCall(node);
    }
}
