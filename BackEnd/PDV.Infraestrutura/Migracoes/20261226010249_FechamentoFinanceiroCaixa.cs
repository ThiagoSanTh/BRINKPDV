using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PDV.Infraestrutura.Migracoes
{
    /// <inheritdoc />
    public partial class FechamentoFinanceiroCaixa : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "canceled_at",
                table: "sales",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "canceled_by_user_id",
                table: "sales",
                type: "varchar",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "cancellation_reason",
                table: "sales",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "status",
                table: "sales",
                type: "text",
                nullable: false,
                defaultValue: "Concluída");

            migrationBuilder.AddColumn<string>(
                name: "cash_session_id",
                table: "cash_movements",
                type: "varchar",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "origin",
                table: "cash_movements",
                type: "text",
                nullable: false,
                defaultValue: "manual");

            migrationBuilder.AddColumn<string>(
                name: "payment_method",
                table: "cash_movements",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "reference_id",
                table: "cash_movements",
                type: "varchar",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "cash_sessions",
                columns: table => new
                {
                    id = table.Column<string>(type: "varchar", nullable: false),
                    opened_by_user_id = table.Column<string>(type: "varchar", nullable: true),
                    closed_by_user_id = table.Column<string>(type: "varchar", nullable: true),
                    opened_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    closed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    initial_balance = table.Column<decimal>(type: "numeric(10,2)", nullable: false),
                    expected_balance = table.Column<decimal>(type: "numeric(10,2)", nullable: true),
                    counted_balance = table.Column<decimal>(type: "numeric(10,2)", nullable: true),
                    difference = table.Column<decimal>(type: "numeric(10,2)", nullable: true),
                    observation = table.Column<string>(type: "text", nullable: true),
                    status = table.Column<string>(type: "text", nullable: false, defaultValue: "aberta")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_cash_sessions", x => x.id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_sales_status",
                table: "sales",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "IX_cash_movements_cash_session_id",
                table: "cash_movements",
                column: "cash_session_id");

            migrationBuilder.CreateIndex(
                name: "IX_cash_movements_reference_id",
                table: "cash_movements",
                column: "reference_id");

            migrationBuilder.CreateIndex(
                name: "IX_cash_sessions_opened_at",
                table: "cash_sessions",
                column: "opened_at");

            migrationBuilder.CreateIndex(
                name: "IX_cash_sessions_status",
                table: "cash_sessions",
                column: "status");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "cash_sessions");

            migrationBuilder.DropIndex(
                name: "IX_sales_status",
                table: "sales");

            migrationBuilder.DropIndex(
                name: "IX_cash_movements_cash_session_id",
                table: "cash_movements");

            migrationBuilder.DropIndex(
                name: "IX_cash_movements_reference_id",
                table: "cash_movements");

            migrationBuilder.DropColumn(
                name: "canceled_at",
                table: "sales");

            migrationBuilder.DropColumn(
                name: "canceled_by_user_id",
                table: "sales");

            migrationBuilder.DropColumn(
                name: "cancellation_reason",
                table: "sales");

            migrationBuilder.DropColumn(
                name: "status",
                table: "sales");

            migrationBuilder.DropColumn(
                name: "cash_session_id",
                table: "cash_movements");

            migrationBuilder.DropColumn(
                name: "origin",
                table: "cash_movements");

            migrationBuilder.DropColumn(
                name: "payment_method",
                table: "cash_movements");

            migrationBuilder.DropColumn(
                name: "reference_id",
                table: "cash_movements");
        }
    }
}
