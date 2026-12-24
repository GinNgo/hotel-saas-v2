using HotelSaas.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HotelSaas.Infrastructure.Persistence.Configurations;

public sealed class GuestConversationConfiguration : IEntityTypeConfiguration<GuestConversation>
{
    public void Configure(EntityTypeBuilder<GuestConversation> builder)
    {
        builder.ToTable("GuestConversations");
        builder.HasKey(c => c.Id);
        builder.HasOne<User>().WithMany().HasForeignKey(c => c.GuestUserId).OnDelete(DeleteBehavior.Cascade);
        builder.Property(c => c.Revision).IsConcurrencyToken();
        builder.Property(c => c.Title).HasMaxLength(100);
        builder.HasIndex(c => new { c.GuestUserId, c.ClientRequestId }).IsUnique();
        builder.HasIndex(c => new { c.GuestUserId, c.UpdatedAt });
        builder.HasIndex(c => new { c.ExpiresAt, c.Id });
    }
}

public sealed class GuestMessageConfiguration : IEntityTypeConfiguration<GuestMessage>
{
    public void Configure(EntityTypeBuilder<GuestMessage> builder)
    {
        builder.ToTable("GuestMessages");
        builder.HasKey(m => m.Id);
        builder.HasOne(m => m.Conversation).WithMany().HasForeignKey(m => m.ConversationId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(m => new { m.ConversationId, m.Turn, m.IsAssistant }).IsUnique();
        builder.HasIndex(m => new { m.ConversationId, m.ClientMessageId, m.IsAssistant }).IsUnique();
        builder.Property(m => m.ResponseJson).HasColumnType("jsonb");
    }
}
