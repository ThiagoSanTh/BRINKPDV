using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PDV.Infraestrutura.Migracoes
{
    /// <inheritdoc />
    public partial class OrdemServicoPecasFinanceiro : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "paid",
                table: "service_orders",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "paid_at",
                table: "service_orders",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "parts_items",
                table: "service_orders",
                type: "text",
                nullable: false,
                defaultValueSql: "'[]'");

            migrationBuilder.AddColumn<string>(
                name: "payment_method",
                table: "service_orders",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "technician_user_id",
                table: "service_orders",
                type: "varchar",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_service_orders_technician_user_id",
                table: "service_orders",
                column: "technician_user_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_service_orders_technician_user_id",
                table: "service_orders");

            migrationBuilder.DropColumn(
                name: "paid",
                table: "service_orders");

            migrationBuilder.DropColumn(
                name: "paid_at",
                table: "service_orders");

            migrationBuilder.DropColumn(
                name: "parts_items",
                table: "service_orders");

            migrationBuilder.DropColumn(
                name: "payment_method",
                table: "service_orders");

            migrationBuilder.DropColumn(
                name: "technician_user_id",
                table: "service_orders");
        }
    }
}
