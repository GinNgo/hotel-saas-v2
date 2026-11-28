using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HotelSaas.Infrastructure.Migrations
{
    /// <summary>
    /// Persists password lockout state without changing existing account or contract data.
    /// </summary>
    public partial class AddUserLockoutFields : Migration
    {
        /// <summary>
        /// Adds the failure counter and optional UTC deadline; existing users start unlocked.
        /// </summary>
        /// <param name="migrationBuilder">The builder for the lockout schema operations.</param>
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "FailedLoginCount",
                table: "Users",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<DateTime>(
                name: "LockoutEndUtc",
                table: "Users",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <summary>
        /// Removes only the password lockout fields when reverting this migration.
        /// </summary>
        /// <param name="migrationBuilder">The builder for the lockout rollback operations.</param>
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FailedLoginCount",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "LockoutEndUtc",
                table: "Users");
        }
    }
}
