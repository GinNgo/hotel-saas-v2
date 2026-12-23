using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HotelSaas.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class GuestReviewPhotos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Preserve all historical reviews. If a previous race left duplicates,
            // reconcile them before retrying the upgrade.
            migrationBuilder.Sql("""
                DO $reviews$
                BEGIN
                    IF EXISTS (SELECT 1 FROM "GuestReviews"
                               GROUP BY "ReservationId" HAVING count(*) > 1) THEN
                        RAISE EXCEPTION 'Duplicate guest reviews exist. Reconcile reviews per ReservationId before upgrading.';
                    END IF;
                END $reviews$;
                """);

            migrationBuilder.DropIndex(
                name: "IX_GuestReviews_ReservationId",
                table: "GuestReviews");

            migrationBuilder.CreateTable(
                name: "GuestReviewPhotos",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    GuestReviewId = table.Column<Guid>(type: "uuid", nullable: false),
                    Position = table.Column<int>(type: "integer", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GuestReviewPhotos", x => x.Id);
                    table.CheckConstraint("CK_GuestReviewPhotos_Position", "\"Position\" BETWEEN 0 AND 4");
                    table.ForeignKey(
                        name: "FK_GuestReviewPhotos_GuestReviews_GuestReviewId",
                        column: x => x.GuestReviewId,
                        principalTable: "GuestReviews",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "GuestReviewPhotoContent",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    Image = table.Column<byte[]>(type: "bytea", nullable: false),
                    Thumbnail = table.Column<byte[]>(type: "bytea", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GuestReviewPhotoContent", x => x.Id);
                    table.ForeignKey(
                        name: "FK_GuestReviewPhotoContent_GuestReviewPhotos_Id",
                        column: x => x.Id,
                        principalTable: "GuestReviewPhotos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "UX_GuestReviews_ReservationId",
                table: "GuestReviews",
                column: "ReservationId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_GuestReviewPhotos_GuestReviewId_Position",
                table: "GuestReviewPhotos",
                columns: new[] { "GuestReviewId", "Position" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "GuestReviewPhotoContent");

            migrationBuilder.DropTable(
                name: "GuestReviewPhotos");

            migrationBuilder.DropIndex(
                name: "UX_GuestReviews_ReservationId",
                table: "GuestReviews");

            migrationBuilder.CreateIndex(
                name: "IX_GuestReviews_ReservationId",
                table: "GuestReviews",
                column: "ReservationId");
        }
    }
}
