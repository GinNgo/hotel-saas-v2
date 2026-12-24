using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HotelSaas.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class RoomTypeGallery : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string[]>(
                name: "AdditionalImageUrls",
                table: "RoomTypes",
                type: "text[]",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "RoomTypePhotos",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    PropertyId = table.Column<Guid>(type: "uuid", nullable: false),
                    RoomTypeId = table.Column<Guid>(type: "uuid", nullable: false),
                    Image = table.Column<byte[]>(type: "bytea", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RoomTypePhotos", x => x.Id);
                    table.ForeignKey(
                        name: "FK_RoomTypePhotos_RoomTypes_TenantId_PropertyId_RoomTypeId",
                        columns: x => new { x.TenantId, x.PropertyId, x.RoomTypeId },
                        principalTable: "RoomTypes",
                        principalColumns: new[] { "TenantId", "PropertyId", "Id" },
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_RoomTypePhotos_TenantId_PropertyId_RoomTypeId",
                table: "RoomTypePhotos",
                columns: new[] { "TenantId", "PropertyId", "RoomTypeId" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "RoomTypePhotos");

            migrationBuilder.DropColumn(
                name: "AdditionalImageUrls",
                table: "RoomTypes");
        }
    }
}
