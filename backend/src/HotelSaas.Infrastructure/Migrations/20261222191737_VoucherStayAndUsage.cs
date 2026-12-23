using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HotelSaas.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class VoucherStayAndUsage : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "PromotionId",
                table: "Reservations",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MaxUsagePerUser",
                table: "Promotions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "StayEndsOn",
                table: "Promotions",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "StayStartsOn",
                table: "Promotions",
                type: "date",
                nullable: true);

            migrationBuilder.AddUniqueConstraint(
                name: "AK_Promotions_TenantId_Id",
                table: "Promotions",
                columns: new[] { "TenantId", "Id" });

            // Earlier releases stored the code only in serialized online hold snapshots.
            // Keep free-form notes, manual bookings and ambiguous/reused codes untouched.
            // CurrentUsage already includes these claims, so never increment it here.
            migrationBuilder.Sql("""
                WITH unique_codes AS (
                    SELECT "TenantId", "Code"
                    FROM "Promotions"
                    GROUP BY "TenantId", "Code"
                    HAVING count(*) = 1
                ), bookings AS MATERIALIZED (
                    SELECT "Id", "TenantId", "CreatedAtUtc",
                        CASE WHEN pg_input_is_valid("Notes", 'jsonb') THEN "Notes"::jsonb END AS snap
                    FROM "Reservations"
                    WHERE "Notes" LIKE '%"PromoCode"%'
                )
                UPDATE "Reservations" AS r
                SET "PromotionId" = p."Id",
                    "Notes" = jsonb_set(b.snap, '{PromoTerms}', jsonb_build_object(
                        'Id', p."Id", 'Code', p."Code", 'Name', p."Name", 'Type', p."Type",
                        'Value', p."Value", 'MinNights', p."MinNights", 'EndsAtUtc', p."EndsAtUtc",
                        'StayStartsOn', NULL, 'StayEndsOn', NULL
                    ))::text
                FROM bookings b
                JOIN "Promotions" p ON p."TenantId" = b."TenantId"
                    AND p."Code" = upper(trim(b.snap ->> 'PromoCode'))
                JOIN unique_codes u ON p."TenantId" = u."TenantId" AND p."Code" = u."Code"
                WHERE r."Id" = b."Id" AND r."TenantId" = b."TenantId"
                    AND b.snap ->> 'IsOnlineHold' = 'true'
                    AND b.snap ->> 'LookupToken' IS NOT NULL
                    AND p."CurrentUsage" > 0 AND p."CreatedAtUtc" <= b."CreatedAtUtc";
                """);

            migrationBuilder.CreateIndex(
                name: "IX_Reservations_TenantId_PromotionId_GuestUserId",
                table: "Reservations",
                columns: new[] { "TenantId", "PromotionId", "GuestUserId" },
                filter: "\"PromotionId\" IS NOT NULL");

            migrationBuilder.AddForeignKey(
                name: "FK_Reservations_Promotions_TenantId_PromotionId",
                table: "Reservations",
                columns: new[] { "TenantId", "PromotionId" },
                principalTable: "Promotions",
                principalColumns: new[] { "TenantId", "Id" },
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Reservations_Promotions_TenantId_PromotionId",
                table: "Reservations");

            migrationBuilder.DropIndex(
                name: "IX_Reservations_TenantId_PromotionId_GuestUserId",
                table: "Reservations");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_Promotions_TenantId_Id",
                table: "Promotions");

            migrationBuilder.DropColumn(
                name: "PromotionId",
                table: "Reservations");

            migrationBuilder.DropColumn(
                name: "MaxUsagePerUser",
                table: "Promotions");

            migrationBuilder.DropColumn(
                name: "StayEndsOn",
                table: "Promotions");

            migrationBuilder.DropColumn(
                name: "StayStartsOn",
                table: "Promotions");
        }
    }
}
