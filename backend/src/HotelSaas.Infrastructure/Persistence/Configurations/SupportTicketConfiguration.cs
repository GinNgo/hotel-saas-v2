using HotelSaas.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HotelSaas.Infrastructure.Persistence.Configurations;

internal sealed class SupportTicketConfiguration :
    IEntityTypeConfiguration<SupportTicket>, IEntityTypeConfiguration<SupportMessage>,
    IEntityTypeConfiguration<SupportCallback>, IEntityTypeConfiguration<SupportCall>,
    IEntityTypeConfiguration<SupportHandover>
{
    public void Configure(EntityTypeBuilder<SupportTicket> b)
    {
        b.ToTable("SupportTickets");
        b.Property(t => t.Subject).HasMaxLength(150);
        b.Property(t => t.Version).IsConcurrencyToken();
        b.Property(t => t.LastSequence).IsConcurrencyToken();
        b.Property(t => t.OwnerReadThrough).IsConcurrencyToken();
        b.Property(t => t.AdminReadThrough).IsConcurrencyToken();
        b.HasOne<Property>().WithMany().HasForeignKey(t => t.PropertyId).OnDelete(DeleteBehavior.Restrict);
        b.HasIndex(t => new { t.TenantId, t.PropertyId, t.CreatedById, t.ClientRequestId }).IsUnique();
        b.HasIndex(t => new { t.TenantId, t.PropertyId, t.OwnerId, t.ActivityAtUtc });
        b.HasIndex(t => new { t.AdminId, t.ActivityAtUtc });
    }

    private static void Child<T>(EntityTypeBuilder<T> b, string table) where T : class
    {
        b.ToTable(table);
        b.HasOne<SupportTicket>().WithMany().HasForeignKey("TicketId", "TenantId", "PropertyId")
            .HasPrincipalKey(t => new { t.Id, t.TenantId, t.PropertyId }).OnDelete(DeleteBehavior.Cascade);
    }

    public void Configure(EntityTypeBuilder<SupportMessage> b)
    {
        Child(b, "SupportMessages");
        b.Property(t => t.Content).HasMaxLength(2000);
        b.HasIndex(t => new { t.TicketId, t.Sequence }).IsUnique();
        b.HasIndex(t => new { t.TicketId, t.SenderId, t.ClientMessageId }).IsUnique();
    }

    public void Configure(EntityTypeBuilder<SupportHandover> b)
    {
        Child(b, "SupportHandovers");
        b.HasIndex(t => new { t.TicketId, t.Version }).IsUnique();
    }

    public void Configure(EntityTypeBuilder<SupportCallback> b)
    {
        Child(b, "SupportCallbacks");
        b.Property(t => t.Status).HasConversion<string>().HasMaxLength(16);
        b.HasIndex(t => t.TicketId).IsUnique().HasFilter("\"Status\" IN ('Pending', 'Confirmed')");
    }

    public void Configure(EntityTypeBuilder<SupportCall> b)
    {
        Child(b, "SupportCalls");
        b.Property(t => t.Status).HasConversion<string>().HasMaxLength(16);
        b.HasIndex(t => t.TicketId).IsUnique().HasFilter("\"Status\" IN ('Ringing', 'Active')");
        b.HasOne<SupportCallback>().WithMany().HasForeignKey(c => new { c.CallbackId, c.TicketId })
            .HasPrincipalKey(c => new { c.Id, c.TicketId }).OnDelete(DeleteBehavior.Restrict);
    }
}
