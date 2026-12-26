using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PDV.Infraestrutura.Migracoes
{
    /// <inheritdoc />
    public partial class NumeroOsUnico : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateSequence(
                name: "service_order_number_seq");

            migrationBuilder.Sql("""
                DO $$
                DECLARE
                    maior bigint;
                BEGIN
                    SELECT COALESCE(MAX(CAST(SUBSTRING(order_number FROM '([0-9]+)$') AS bigint)), 0)
                    INTO maior
                    FROM service_orders
                    WHERE order_number ~ '^OS-[0-9]+$';

                    IF maior > 0 THEN
                        PERFORM setval('service_order_number_seq', maior, true);
                    ELSE
                        PERFORM setval('service_order_number_seq', 1, false);
                    END IF;
                END $$;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropSequence(
                name: "service_order_number_seq");
        }
    }
}
