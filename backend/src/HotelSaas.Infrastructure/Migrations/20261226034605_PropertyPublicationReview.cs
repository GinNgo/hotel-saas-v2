using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HotelSaas.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class PropertyPublicationReview : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ReviewNote",
                table: "Properties",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReviewStatus",
                table: "Properties",
                type: "character varying(32)",
                maxLength: 32,
                nullable: false,
                defaultValue: "Draft");
            // Existing public listings retain approval. Hidden rows have no verified review history.
            migrationBuilder.Sql("""
                UPDATE "Properties" SET "ReviewStatus" = 'Approved' WHERE "IsPublished";
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ReviewNote",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "ReviewStatus",
                table: "Properties");
        }
    }
}
