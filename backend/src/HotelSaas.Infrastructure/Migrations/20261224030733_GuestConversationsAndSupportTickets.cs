using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HotelSaas.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class GuestConversationsAndSupportTickets : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "GuestConversations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    GuestUserId = table.Column<Guid>(type: "uuid", nullable: false),
                    ClientRequestId = table.Column<Guid>(type: "uuid", nullable: false),
                    Title = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ExpiresAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Revision = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GuestConversations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_GuestConversations_Users_GuestUserId",
                        column: x => x.GuestUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SupportTickets",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    PropertyId = table.Column<Guid>(type: "uuid", nullable: false),
                    PropertyName = table.Column<string>(type: "text", nullable: false),
                    Subject = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    CreatedById = table.Column<Guid>(type: "uuid", nullable: false),
                    ClientRequestId = table.Column<Guid>(type: "uuid", nullable: false),
                    OwnerId = table.Column<Guid>(type: "uuid", nullable: false),
                    OwnerName = table.Column<string>(type: "text", nullable: false),
                    AdminId = table.Column<Guid>(type: "uuid", nullable: true),
                    AdminName = table.Column<string>(type: "text", nullable: true),
                    Version = table.Column<int>(type: "integer", nullable: false),
                    LastSequence = table.Column<int>(type: "integer", nullable: false),
                    OwnerReadThrough = table.Column<int>(type: "integer", nullable: false),
                    AdminReadThrough = table.Column<int>(type: "integer", nullable: false),
                    ActivityAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    LatestCallbackId = table.Column<Guid>(type: "uuid", nullable: true),
                    LatestCallId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SupportTickets", x => x.Id);
                    table.UniqueConstraint("AK_SupportTickets_Id_TenantId_PropertyId", x => new { x.Id, x.TenantId, x.PropertyId });
                    table.ForeignKey(
                        name: "FK_SupportTickets_Properties_PropertyId",
                        column: x => x.PropertyId,
                        principalTable: "Properties",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "GuestMessages",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ConversationId = table.Column<Guid>(type: "uuid", nullable: false),
                    ClientMessageId = table.Column<Guid>(type: "uuid", nullable: false),
                    Turn = table.Column<long>(type: "bigint", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    IsAssistant = table.Column<bool>(type: "boolean", nullable: false),
                    IsPersonal = table.Column<bool>(type: "boolean", nullable: false),
                    Content = table.Column<string>(type: "text", nullable: false),
                    ResponseJson = table.Column<string>(type: "jsonb", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GuestMessages", x => x.Id);
                    table.ForeignKey(
                        name: "FK_GuestMessages_GuestConversations_ConversationId",
                        column: x => x.ConversationId,
                        principalTable: "GuestConversations",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SupportCallbacks",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    PropertyId = table.Column<Guid>(type: "uuid", nullable: false),
                    TicketId = table.Column<Guid>(type: "uuid", nullable: false),
                    StartsAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    EndsAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SupportCallbacks", x => x.Id);
                    table.UniqueConstraint("AK_SupportCallbacks_Id_TicketId", x => new { x.Id, x.TicketId });
                    table.ForeignKey(
                        name: "FK_SupportCallbacks_SupportTickets_TicketId_TenantId_PropertyId",
                        columns: x => new { x.TicketId, x.TenantId, x.PropertyId },
                        principalTable: "SupportTickets",
                        principalColumns: new[] { "Id", "TenantId", "PropertyId" },
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SupportHandovers",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    PropertyId = table.Column<Guid>(type: "uuid", nullable: false),
                    TicketId = table.Column<Guid>(type: "uuid", nullable: false),
                    FromStaffId = table.Column<Guid>(type: "uuid", nullable: false),
                    ToStaffId = table.Column<Guid>(type: "uuid", nullable: false),
                    Version = table.Column<int>(type: "integer", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SupportHandovers", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SupportHandovers_SupportTickets_TicketId_TenantId_PropertyId",
                        columns: x => new { x.TicketId, x.TenantId, x.PropertyId },
                        principalTable: "SupportTickets",
                        principalColumns: new[] { "Id", "TenantId", "PropertyId" },
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SupportMessages",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    PropertyId = table.Column<Guid>(type: "uuid", nullable: false),
                    TicketId = table.Column<Guid>(type: "uuid", nullable: false),
                    Sequence = table.Column<int>(type: "integer", nullable: false),
                    SenderId = table.Column<Guid>(type: "uuid", nullable: false),
                    SenderName = table.Column<string>(type: "text", nullable: false),
                    Content = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    ClientMessageId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SupportMessages", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SupportMessages_SupportTickets_TicketId_TenantId_PropertyId",
                        columns: x => new { x.TicketId, x.TenantId, x.PropertyId },
                        principalTable: "SupportTickets",
                        principalColumns: new[] { "Id", "TenantId", "PropertyId" },
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SupportCalls",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    PropertyId = table.Column<Guid>(type: "uuid", nullable: false),
                    TicketId = table.Column<Guid>(type: "uuid", nullable: false),
                    CallbackId = table.Column<Guid>(type: "uuid", nullable: true),
                    CallerId = table.Column<Guid>(type: "uuid", nullable: false),
                    CalleeId = table.Column<Guid>(type: "uuid", nullable: false),
                    CallerDeviceId = table.Column<Guid>(type: "uuid", nullable: false),
                    CalleeDeviceId = table.Column<Guid>(type: "uuid", nullable: true),
                    AnsweredAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    EndedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    ExpiresAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SupportCalls", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SupportCalls_SupportCallbacks_CallbackId_TicketId",
                        columns: x => new { x.CallbackId, x.TicketId },
                        principalTable: "SupportCallbacks",
                        principalColumns: new[] { "Id", "TicketId" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SupportCalls_SupportTickets_TicketId_TenantId_PropertyId",
                        columns: x => new { x.TicketId, x.TenantId, x.PropertyId },
                        principalTable: "SupportTickets",
                        principalColumns: new[] { "Id", "TenantId", "PropertyId" },
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_GuestConversations_ExpiresAt_Id",
                table: "GuestConversations",
                columns: new[] { "ExpiresAt", "Id" });

            migrationBuilder.CreateIndex(
                name: "IX_GuestConversations_GuestUserId_ClientRequestId",
                table: "GuestConversations",
                columns: new[] { "GuestUserId", "ClientRequestId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_GuestConversations_GuestUserId_UpdatedAt",
                table: "GuestConversations",
                columns: new[] { "GuestUserId", "UpdatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_GuestMessages_ConversationId_ClientMessageId_IsAssistant",
                table: "GuestMessages",
                columns: new[] { "ConversationId", "ClientMessageId", "IsAssistant" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_GuestMessages_ConversationId_Turn_IsAssistant",
                table: "GuestMessages",
                columns: new[] { "ConversationId", "Turn", "IsAssistant" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SupportCallbacks_TicketId",
                table: "SupportCallbacks",
                column: "TicketId",
                unique: true,
                filter: "\"Status\" IN ('Pending', 'Confirmed')");

            migrationBuilder.CreateIndex(
                name: "IX_SupportCallbacks_TicketId_TenantId_PropertyId",
                table: "SupportCallbacks",
                columns: new[] { "TicketId", "TenantId", "PropertyId" });

            migrationBuilder.CreateIndex(
                name: "IX_SupportCalls_CallbackId_TicketId",
                table: "SupportCalls",
                columns: new[] { "CallbackId", "TicketId" });

            migrationBuilder.CreateIndex(
                name: "IX_SupportCalls_TicketId",
                table: "SupportCalls",
                column: "TicketId",
                unique: true,
                filter: "\"Status\" IN ('Ringing', 'Active')");

            migrationBuilder.CreateIndex(
                name: "IX_SupportCalls_TicketId_TenantId_PropertyId",
                table: "SupportCalls",
                columns: new[] { "TicketId", "TenantId", "PropertyId" });

            migrationBuilder.CreateIndex(
                name: "IX_SupportHandovers_TicketId_TenantId_PropertyId",
                table: "SupportHandovers",
                columns: new[] { "TicketId", "TenantId", "PropertyId" });

            migrationBuilder.CreateIndex(
                name: "IX_SupportHandovers_TicketId_Version",
                table: "SupportHandovers",
                columns: new[] { "TicketId", "Version" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SupportMessages_TicketId_SenderId_ClientMessageId",
                table: "SupportMessages",
                columns: new[] { "TicketId", "SenderId", "ClientMessageId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SupportMessages_TicketId_Sequence",
                table: "SupportMessages",
                columns: new[] { "TicketId", "Sequence" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SupportMessages_TicketId_TenantId_PropertyId",
                table: "SupportMessages",
                columns: new[] { "TicketId", "TenantId", "PropertyId" });

            migrationBuilder.CreateIndex(
                name: "IX_SupportTickets_AdminId_ActivityAtUtc",
                table: "SupportTickets",
                columns: new[] { "AdminId", "ActivityAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_SupportTickets_PropertyId",
                table: "SupportTickets",
                column: "PropertyId");

            migrationBuilder.CreateIndex(
                name: "IX_SupportTickets_TenantId_PropertyId_CreatedById_ClientReques~",
                table: "SupportTickets",
                columns: new[] { "TenantId", "PropertyId", "CreatedById", "ClientRequestId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SupportTickets_TenantId_PropertyId_OwnerId_ActivityAtUtc",
                table: "SupportTickets",
                columns: new[] { "TenantId", "PropertyId", "OwnerId", "ActivityAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "GuestMessages");

            migrationBuilder.DropTable(
                name: "SupportCalls");

            migrationBuilder.DropTable(
                name: "SupportHandovers");

            migrationBuilder.DropTable(
                name: "SupportMessages");

            migrationBuilder.DropTable(
                name: "GuestConversations");

            migrationBuilder.DropTable(
                name: "SupportCallbacks");

            migrationBuilder.DropTable(
                name: "SupportTickets");
        }
    }
}
