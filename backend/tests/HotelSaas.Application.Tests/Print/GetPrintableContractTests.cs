using HotelSaas.Application.Common.Options;
using HotelSaas.Application.Print.DTOs;
using HotelSaas.Application.Print.Queries.GetPrintableContract;
using HotelSaas.Application.Tests.Auth;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using Microsoft.Extensions.Options;

namespace HotelSaas.Application.Tests.Print;

/// <summary>
/// Verifies that printable SaaS contracts use configured legal details without changing the legacy fallback.
/// </summary>
public sealed class GetPrintableContractTests
{
    /// <summary>
    /// Confirms the handler maps all five platform fields from injected options.
    /// </summary>
    /// <returns>A task that completes after checking the printable contract.</returns>
    [Fact]
    public async Task HandleUsesInjectedPlatformLegalDetails()
    {
        var options = new PlatformLegalOptions
        {
            CompanyName = "Example Platform Ltd.",
            Address = "10 Example Street",
            TaxCode = "0012345678",
            Hotline = "1800 1234",
            Representative = "Example Legal Representative"
        };

        var result = await GetContractAsync(Options.Create(options));

        Assert.Equal(options.CompanyName, result.PlatformCompanyName);
        Assert.Equal(options.Address, result.PlatformAddress);
        Assert.Equal(options.TaxCode, result.PlatformTaxCode);
        Assert.Equal(options.Hotline, result.PlatformHotline);
        Assert.Equal(options.Representative, result.PlatformRepresentative);
    }

    /// <summary>
    /// Confirms absent options preserve the exact platform identity previously shown on contracts.
    /// </summary>
    /// <returns>A task that completes after checking all five legacy values.</returns>
    [Fact]
    public async Task HandlePreservesContractDefaultsWhenOptionsAreNull()
    {
        var result = await GetContractAsync(null);

        Assert.Equal("CÔNG TY CỔ PHẦN CÔNG NGHỆ NỀN TẢNG KHÁCH SẠN HOTEL SAAS VIỆT NAM", result.PlatformCompanyName);
        Assert.Equal("Tầng 18, Tòa nhà Innovation Hub, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh", result.PlatformAddress);
        Assert.Equal("0318889999", result.PlatformTaxCode);
        Assert.Equal("1900 8899", result.PlatformHotline);
        Assert.Equal("Đại diện Pháp luật Nền tảng Hotel SaaS", result.PlatformRepresentative);
    }

    /// <summary>
    /// Reads a fixture contract as a platform administrator to isolate legal field mapping.
    /// </summary>
    /// <param name="options">The platform legal configuration supplied to the handler.</param>
    /// <returns>The printable contract returned by the handler.</returns>
    private static Task<PrintableContractDto> GetContractAsync(IOptions<PlatformLegalOptions>? options)
    {
        var contract = new TenantContract { Id = Guid.NewGuid(), TenantId = Guid.NewGuid() };
        var context = new Gap02TestDbContext(contract: contract);
        var caller = new CurrentUserContext(new CurrentTenantService(), new CurrentPropertyService())
        {
            GlobalRole = GlobalUserRole.SuperAdmin
        };
        return new GetPrintableContractQueryHandler(context, caller, options)
            .Handle(new GetPrintableContractQuery(contract.Id), CancellationToken.None);
    }
}
