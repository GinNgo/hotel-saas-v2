namespace HotelSaas.Application.Common.Models;

/// <summary>Independent rollouts for guest assistance and property support.</summary>
public sealed class ExperienceOptions
{
    public const string SectionName = "Experience";
    public bool Chat { get; set; } = true;
    public bool Images { get; set; } = true;
    public bool History { get; set; } = true;
    public bool Support { get; set; } = true;
    public bool Voice { get; set; } = true;
    public bool Handover { get; set; } = true;

    public void ApplyDependencies()
    {
        Images &= Chat;
        History &= Chat;
        Voice &= Support;
        Handover &= Support;
    }
}
