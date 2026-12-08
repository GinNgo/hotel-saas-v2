using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HotelSaas.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddGuestProfileCashierShiftAndSmartLock : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CashierShifts",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    PropertyId = table.Column<Guid>(type: "uuid", nullable: false),
                    CashierUserId = table.Column<Guid>(type: "uuid", nullable: false),
                    CashierName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    ShiftCode = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    OpenedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ClosedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    OpeningFloatVnd = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false, defaultValue: 0m),
                    ExpectedCashVnd = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false, defaultValue: 0m),
                    ActualCountedCashVnd = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: true),
                    VarianceVnd = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: true),
                    CashRevenueVnd = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false, defaultValue: 0m),
                    TransferRevenueVnd = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false, defaultValue: 0m),
                    RefundPayoutVnd = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false, defaultValue: 0m),
                    Status = table.Column<int>(type: "integer", nullable: false, defaultValue: 1),
                    HandoverNotes = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CashierShifts", x => x.Id);
                    table.CheckConstraint("CK_CashierShifts_CashRevenueVnd", "\"CashRevenueVnd\" >= 0");
                    table.CheckConstraint("CK_CashierShifts_OpeningFloatVnd", "\"OpeningFloatVnd\" >= 0");
                    table.CheckConstraint("CK_CashierShifts_RefundPayoutVnd", "\"RefundPayoutVnd\" >= 0");
                    table.CheckConstraint("CK_CashierShifts_TransferRevenueVnd", "\"TransferRevenueVnd\" >= 0");
                    table.ForeignKey(
                        name: "FK_CashierShifts_Properties_PropertyId",
                        column: x => x.PropertyId,
                        principalTable: "Properties",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CashierShifts_Properties_Tenant_Property",
                        columns: x => new { x.TenantId, x.PropertyId },
                        principalTable: "Properties",
                        principalColumns: new[] { "TenantId", "Id" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CashierShifts_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CashierShifts_Users_CashierUserId",
                        column: x => x.CashierUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "GuestProfiles",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    FullName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    NormalizedPhone = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: true),
                    NormalizedEmail = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    IdNumber = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                    IdType = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: true),
                    Nationality = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                    DateOfBirth = table.Column<DateOnly>(type: "date", nullable: true),
                    IsVip = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    IsBlacklisted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    Notes = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    TotalStays = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                    TotalSpentVnd = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false, defaultValue: 0m),
                    LastStayAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GuestProfiles", x => x.Id);
                    table.CheckConstraint("CK_GuestProfiles_TotalSpentVnd", "\"TotalSpentVnd\" >= 0");
                    table.CheckConstraint("CK_GuestProfiles_TotalStays", "\"TotalStays\" >= 0");
                    table.ForeignKey(
                        name: "FK_GuestProfiles_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "SmartLockDevices",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    PropertyId = table.Column<Guid>(type: "uuid", nullable: false),
                    RoomId = table.Column<Guid>(type: "uuid", nullable: false),
                    DeviceCode = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    DeviceName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Provider = table.Column<int>(type: "integer", nullable: false, defaultValue: 1),
                    BatteryPercent = table.Column<int>(type: "integer", nullable: false, defaultValue: 100),
                    IsOnline = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    FirmwareVersion = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                    LastHeartbeatUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SmartLockDevices", x => x.Id);
                    table.UniqueConstraint("UX_SmartLockDevices_PropertyId_Id", x => new { x.PropertyId, x.Id });
                    table.CheckConstraint("CK_SmartLockDevices_BatteryPercent", "\"BatteryPercent\" >= 0 AND \"BatteryPercent\" <= 100");
                    table.ForeignKey(
                        name: "FK_SmartLockDevices_Properties_PropertyId",
                        column: x => x.PropertyId,
                        principalTable: "Properties",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SmartLockDevices_Properties_Tenant_Property",
                        columns: x => new { x.TenantId, x.PropertyId },
                        principalTable: "Properties",
                        principalColumns: new[] { "TenantId", "Id" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SmartLockDevices_Rooms_Property_Room",
                        columns: x => new { x.PropertyId, x.RoomId },
                        principalTable: "Rooms",
                        principalColumns: new[] { "PropertyId", "Id" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SmartLockDevices_Rooms_RoomId",
                        column: x => x.RoomId,
                        principalTable: "Rooms",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SmartLockDevices_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "SmartLockAccessLogs",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    PropertyId = table.Column<Guid>(type: "uuid", nullable: false),
                    RoomId = table.Column<Guid>(type: "uuid", nullable: false),
                    SmartLockDeviceId = table.Column<Guid>(type: "uuid", nullable: true),
                    ReservationId = table.Column<Guid>(type: "uuid", nullable: true),
                    Action = table.Column<int>(type: "integer", nullable: false),
                    MaskedPin = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: true),
                    ActorUserId = table.Column<Guid>(type: "uuid", nullable: true),
                    ActorName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Reason = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SmartLockAccessLogs", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SmartLockAccessLogs_Properties_PropertyId",
                        column: x => x.PropertyId,
                        principalTable: "Properties",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SmartLockAccessLogs_Properties_Tenant_Property",
                        columns: x => new { x.TenantId, x.PropertyId },
                        principalTable: "Properties",
                        principalColumns: new[] { "TenantId", "Id" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SmartLockAccessLogs_Reservations_Property_Res",
                        columns: x => new { x.PropertyId, x.ReservationId },
                        principalTable: "Reservations",
                        principalColumns: new[] { "PropertyId", "Id" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SmartLockAccessLogs_Reservations_ReservationId",
                        column: x => x.ReservationId,
                        principalTable: "Reservations",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SmartLockAccessLogs_Rooms_Property_Room",
                        columns: x => new { x.PropertyId, x.RoomId },
                        principalTable: "Rooms",
                        principalColumns: new[] { "PropertyId", "Id" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SmartLockAccessLogs_Rooms_RoomId",
                        column: x => x.RoomId,
                        principalTable: "Rooms",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SmartLockAccessLogs_SmartLockDevices_Property_Device",
                        columns: x => new { x.PropertyId, x.SmartLockDeviceId },
                        principalTable: "SmartLockDevices",
                        principalColumns: new[] { "PropertyId", "Id" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SmartLockAccessLogs_SmartLockDevices_SmartLockDeviceId",
                        column: x => x.SmartLockDeviceId,
                        principalTable: "SmartLockDevices",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SmartLockAccessLogs_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SmartLockAccessLogs_Users_ActorUserId",
                        column: x => x.ActorUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CashierShifts_CashierUserId",
                table: "CashierShifts",
                column: "CashierUserId");

            migrationBuilder.CreateIndex(
                name: "IX_CashierShifts_Property_Cashier_OpenedAt",
                table: "CashierShifts",
                columns: new[] { "PropertyId", "CashierUserId", "OpenedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_CashierShifts_PropertyId_Status",
                table: "CashierShifts",
                columns: new[] { "PropertyId", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_CashierShifts_TenantId_PropertyId",
                table: "CashierShifts",
                columns: new[] { "TenantId", "PropertyId" });

            migrationBuilder.CreateIndex(
                name: "UX_CashierShifts_Property_Cashier_Open",
                table: "CashierShifts",
                columns: new[] { "PropertyId", "CashierUserId" },
                unique: true,
                filter: "\"Status\" = 1");

            migrationBuilder.CreateIndex(
                name: "UX_CashierShifts_PropertyId_ShiftCode",
                table: "CashierShifts",
                columns: new[] { "PropertyId", "ShiftCode" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_GuestProfiles_TenantId_IdNumber",
                table: "GuestProfiles",
                columns: new[] { "TenantId", "IdNumber" },
                filter: "\"IdNumber\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_GuestProfiles_TenantId_NormalizedEmail",
                table: "GuestProfiles",
                columns: new[] { "TenantId", "NormalizedEmail" },
                filter: "\"NormalizedEmail\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "UX_GuestProfiles_TenantId_NormalizedPhone",
                table: "GuestProfiles",
                columns: new[] { "TenantId", "NormalizedPhone" },
                unique: true,
                filter: "\"NormalizedPhone\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_SmartLockAccessLogs_ActorUserId",
                table: "SmartLockAccessLogs",
                column: "ActorUserId");

            migrationBuilder.CreateIndex(
                name: "IX_SmartLockAccessLogs_Property_Device_CreatedAt",
                table: "SmartLockAccessLogs",
                columns: new[] { "PropertyId", "SmartLockDeviceId", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_SmartLockAccessLogs_Property_Res_CreatedAt",
                table: "SmartLockAccessLogs",
                columns: new[] { "PropertyId", "ReservationId", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_SmartLockAccessLogs_Property_Room_CreatedAt",
                table: "SmartLockAccessLogs",
                columns: new[] { "PropertyId", "RoomId", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_SmartLockAccessLogs_ReservationId",
                table: "SmartLockAccessLogs",
                column: "ReservationId");

            migrationBuilder.CreateIndex(
                name: "IX_SmartLockAccessLogs_RoomId",
                table: "SmartLockAccessLogs",
                column: "RoomId");

            migrationBuilder.CreateIndex(
                name: "IX_SmartLockAccessLogs_SmartLockDeviceId",
                table: "SmartLockAccessLogs",
                column: "SmartLockDeviceId");

            migrationBuilder.CreateIndex(
                name: "IX_SmartLockAccessLogs_TenantId_PropertyId",
                table: "SmartLockAccessLogs",
                columns: new[] { "TenantId", "PropertyId" });

            migrationBuilder.CreateIndex(
                name: "IX_SmartLockDevices_RoomId",
                table: "SmartLockDevices",
                column: "RoomId");

            migrationBuilder.CreateIndex(
                name: "IX_SmartLockDevices_TenantId_PropertyId",
                table: "SmartLockDevices",
                columns: new[] { "TenantId", "PropertyId" });

            migrationBuilder.CreateIndex(
                name: "UX_SmartLockDevices_PropertyId_DeviceCode",
                table: "SmartLockDevices",
                columns: new[] { "PropertyId", "DeviceCode" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UX_SmartLockDevices_PropertyId_RoomId",
                table: "SmartLockDevices",
                columns: new[] { "PropertyId", "RoomId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CashierShifts");

            migrationBuilder.DropTable(
                name: "GuestProfiles");

            migrationBuilder.DropTable(
                name: "SmartLockAccessLogs");

            migrationBuilder.DropTable(
                name: "SmartLockDevices");
        }
    }
}
