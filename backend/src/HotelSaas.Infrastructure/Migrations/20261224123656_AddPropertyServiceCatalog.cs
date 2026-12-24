using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HotelSaas.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddPropertyServiceCatalog : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ServiceCatalogItems",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    PropertyId = table.Column<Guid>(type: "uuid", nullable: false),
                    Code = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    Name = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: false),
                    Unit = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Category = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    UnitPrice = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    UnitCost = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: true),
                    ImageUrl = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: true),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    TrackStock = table.Column<bool>(type: "boolean", nullable: false),
                    StockQuantity = table.Column<decimal>(type: "numeric(18,3)", precision: 18, scale: 3, nullable: false),
                    Version = table.Column<Guid>(type: "uuid", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ServiceCatalogItems", x => x.Id);
                    table.UniqueConstraint("AK_ServiceCatalogItems_TenantId_PropertyId_Id", x => new { x.TenantId, x.PropertyId, x.Id });
                    table.CheckConstraint("CK_ServiceCatalogItems_Price", "\"UnitPrice\" >= 0 AND (\"UnitCost\" IS NULL OR \"UnitCost\" >= 0)");
                    table.CheckConstraint("CK_ServiceCatalogItems_Stock", "\"StockQuantity\" >= 0 AND (\"TrackStock\" OR \"StockQuantity\" = 0)");
                    table.ForeignKey(
                        name: "FK_ServiceCatalogItems_Properties_PropertyId",
                        column: x => x.PropertyId,
                        principalTable: "Properties",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ServiceStockMovements",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    PropertyId = table.Column<Guid>(type: "uuid", nullable: false),
                    ServiceCatalogItemId = table.Column<Guid>(type: "uuid", nullable: false),
                    QuantityDelta = table.Column<decimal>(type: "numeric(18,3)", precision: 18, scale: 3, nullable: false),
                    BalanceAfter = table.Column<decimal>(type: "numeric(18,3)", precision: 18, scale: 3, nullable: false),
                    Reason = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    ReservationId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedByUserId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ServiceStockMovements", x => x.Id);
                    table.CheckConstraint("CK_ServiceStockMovements_Quantity", "\"QuantityDelta\" <> 0 AND \"BalanceAfter\" >= 0");
                    table.ForeignKey(
                        name: "FK_ServiceStockMovements_ServiceCatalogItems_TenantId_Property~",
                        columns: x => new { x.TenantId, x.PropertyId, x.ServiceCatalogItemId },
                        principalTable: "ServiceCatalogItems",
                        principalColumns: new[] { "TenantId", "PropertyId", "Id" },
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ServiceCatalogItems_PropertyId",
                table: "ServiceCatalogItems",
                column: "PropertyId");

            migrationBuilder.CreateIndex(
                name: "UX_ServiceCatalogItems_Property_Code",
                table: "ServiceCatalogItems",
                columns: new[] { "TenantId", "PropertyId", "Code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ServiceStockMovements_TenantId_PropertyId_ServiceCatalogIte~",
                table: "ServiceStockMovements",
                columns: new[] { "TenantId", "PropertyId", "ServiceCatalogItemId", "CreatedAtUtc" });

            // Freeze the original ServiceCatalogItem.Defaults for replayable upgrades.
            migrationBuilder.Sql("""
                    INSERT INTO "ServiceCatalogItems"
                        ("Id", "TenantId", "PropertyId", "Code", "Name", "Unit", "Category",
                         "UnitPrice", "IsActive", "TrackStock", "StockQuantity", "Version",
                         "CreatedAtUtc", "UpdatedAtUtc")
                    SELECT gen_random_uuid(), p."TenantId", p."Id", code, label, unit, category,
                           price, true, false, 0, gen_random_uuid(), CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
                    FROM "Properties" AS p CROSS JOIN (VALUES
                        ('MINI-AQUA', 'Nước khoáng Aquafina 500ml', 'chai', 'Minibar', 15000),
                        ('MINI-COCA', 'Coca Cola / Pepsi lon', 'lon', 'Minibar', 20000),
                        ('MINI-REDBULL', 'Nước tăng lực Redbull (Bò Húc)', 'lon', 'Minibar', 25000),
                        ('MINI-BEER', 'Bia Heineken / Tiger lon', 'lon', 'Minibar', 30000),
                        ('MINI-NOODLE', 'Mì ly Handy Hảo Hảo', 'ly', 'Minibar', 20000),
                        ('SVC-LAUNDRY', 'Dịch vụ Giặt sấy lấy liền (1 kg)', 'kg', 'Service', 35000),
                        ('SVC-MOTO', 'Thuê xe máy theo ngày (AirBlade)', 'ngày', 'Service', 150000),
                        ('FB-BUFFET', 'Suất Buffet sáng tại nhà hàng', 'suất', 'FoodBeverage', 120000),
                        ('SURCHARGE-LATE', 'Phụ thu trả muộn', 'lần', 'Surcharge', 200000)
                    ) AS catalog(code, label, unit, category, price)
                    WHERE true
                    ON CONFLICT ("TenantId", "PropertyId", "Code") DO NOTHING;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ServiceStockMovements");

            migrationBuilder.DropTable(
                name: "ServiceCatalogItems");
        }
    }
}
