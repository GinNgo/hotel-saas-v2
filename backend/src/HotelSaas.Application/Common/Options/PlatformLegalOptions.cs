namespace HotelSaas.Application.Common.Options;

/// <summary>
/// Supplies the platform party's legal details on printable SaaS contracts, with defaults matching the existing contract.
/// </summary>
public sealed class PlatformLegalOptions
{
    /// <summary>
    /// Configuration section used to override platform contract details per environment.
    /// </summary>
    public const string SectionName = "PlatformLegal";

    /// <summary>
    /// Registered name of the platform company shown as the service provider.
    /// </summary>
    public string CompanyName { get; set; } = "CÔNG TY CỔ PHẦN CÔNG NGHỆ NỀN TẢNG KHÁCH SẠN HOTEL SAAS VIỆT NAM";

    /// <summary>
    /// Registered address of the platform company for contract correspondence.
    /// </summary>
    public string Address { get; set; } = "Tầng 18, Tòa nhà Innovation Hub, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh";

    /// <summary>
    /// Tax identifier of the platform company, kept as text to preserve its formatting.
    /// </summary>
    public string TaxCode { get; set; } = "0318889999";

    /// <summary>
    /// Public platform contact number printed on contracts.
    /// </summary>
    public string Hotline { get; set; } = "1900 8899";

    /// <summary>
    /// Name or role identifying the platform's legal representative.
    /// </summary>
    public string Representative { get; set; } = "Đại diện Pháp luật Nền tảng Hotel SaaS";
}
