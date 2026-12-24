using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HotelSaas.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class ConfigureSubscriptionTermDiscounts : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "BiennialDiscountPercent",
                table: "SubscriptionPlans",
                type: "numeric(5,2)",
                precision: 5,
                scale: 2,
                nullable: false,
                defaultValue: 25m);

            migrationBuilder.AddColumn<decimal>(
                name: "QuarterlyDiscountPercent",
                table: "SubscriptionPlans",
                type: "numeric(5,2)",
                precision: 5,
                scale: 2,
                nullable: false,
                defaultValue: 5m);

            migrationBuilder.AddColumn<decimal>(
                name: "SemiAnnualDiscountPercent",
                table: "SubscriptionPlans",
                type: "numeric(5,2)",
                precision: 5,
                scale: 2,
                nullable: false,
                defaultValue: 10m);

            migrationBuilder.AddColumn<decimal>(
                name: "TriennialDiscountPercent",
                table: "SubscriptionPlans",
                type: "numeric(5,2)",
                precision: 5,
                scale: 2,
                nullable: false,
                defaultValue: 30m);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "BiennialDiscountPercent",
                table: "SubscriptionPlans");

            migrationBuilder.DropColumn(
                name: "QuarterlyDiscountPercent",
                table: "SubscriptionPlans");

            migrationBuilder.DropColumn(
                name: "SemiAnnualDiscountPercent",
                table: "SubscriptionPlans");

            migrationBuilder.DropColumn(
                name: "TriennialDiscountPercent",
                table: "SubscriptionPlans");
        }
    }
}
