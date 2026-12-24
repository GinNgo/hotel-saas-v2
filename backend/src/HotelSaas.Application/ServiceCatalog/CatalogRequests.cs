using FluentValidation;
using HotelSaas.Application.Common.Models;
using MediatR;

namespace HotelSaas.Application.ServiceCatalog;

public sealed record CatalogDto(Guid Id, string Code, string Name, string Unit, string Category,
    decimal UnitPrice, decimal? UnitCost, string? ImageUrl, bool IsActive, bool TrackStock,
    decimal StockQuantity, Guid Version, DateTime UpdatedAtUtc);
public sealed record StockDto(decimal QuantityDelta, decimal BalanceAfter, string Reason, DateTime CreatedAtUtc);
public sealed record CatalogInput(string Code, string Name, string Unit, string Category,
    decimal UnitPrice, decimal? UnitCost, string? ImageUrl, bool IsActive, bool TrackStock, Guid? Version = null);
public sealed record StockInput(decimal QuantityDelta, string Reason, Guid Version);
public sealed record ListCatalogQuery(bool IncludeInactive) : IRequest<ApiResponse<CatalogDto[]>>;
public sealed record ListStockQuery(Guid Id) : IRequest<ApiResponse<StockDto[]>>;
public sealed record SaveCatalogCommand(Guid? Id, CatalogInput Input) : IRequest<ApiResponse<CatalogDto>>;
public sealed record AdjustCatalogStockCommand(Guid Id, StockInput Input) : IRequest<ApiResponse<CatalogDto>>;

public sealed class SaveCatalogValidator : AbstractValidator<SaveCatalogCommand>
{
    public SaveCatalogValidator()
    {
        RuleFor(x => x.Input.Code).NotEmpty().MaximumLength(50).Matches(@"^[a-zA-Z0-9_-]+$")
            .Must(code => code?.ToUpperInvariant() is not ("CUSTOM-INCIDENTAL" or "CASHIER-SURCHARGE"
                or "CASHIER-INCIDENTAL" or "ROOM" or "DISCOUNT" or "TAX"))
            .WithMessage("Mã này dành cho nghiệp vụ hệ thống.");
        RuleFor(x => x.Input.Name).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Input.Unit).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Input.Category).Must(value => value is "Service" or "Minibar" or "FoodBeverage" or "Surcharge")
            .WithMessage("Nhóm dịch vụ không hợp lệ.");
        RuleFor(x => x.Input.UnitPrice).GreaterThanOrEqualTo(0).PrecisionScale(18, 2, true);
        RuleFor(x => x.Input.UnitCost).GreaterThanOrEqualTo(0).PrecisionScale(18, 2, true);
        RuleFor(x => x.Input.ImageUrl).MaximumLength(2048).Must(url =>
            string.IsNullOrWhiteSpace(url) ||
            (Uri.TryCreate(url, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps) ||
            (url.StartsWith("/uploads/", StringComparison.Ordinal) && !url.Contains("..") && !url.Contains('\\')));
        RuleFor(x => x.Input.Version).NotNull().NotEqual(Guid.Empty).When(x => x.Id.HasValue);
    }
}

public sealed class AdjustCatalogStockValidator : AbstractValidator<AdjustCatalogStockCommand>
{
    public AdjustCatalogStockValidator()
    {
        RuleFor(x => x.Input.QuantityDelta).NotEqual(0).PrecisionScale(18, 3, true);
        RuleFor(x => x.Input.Reason).NotEmpty().MaximumLength(500);
        RuleFor(x => x.Input.Version).NotEmpty();
    }
}
