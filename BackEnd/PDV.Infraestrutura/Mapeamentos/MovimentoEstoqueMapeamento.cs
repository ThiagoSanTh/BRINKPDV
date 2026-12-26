using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PDV.Dominio.Entidades;

namespace PDV.Infraestrutura.Mapeamentos;

public class MovimentoEstoqueMapeamento : IEntityTypeConfiguration<MovimentoEstoque>
{
    public void Configure(EntityTypeBuilder<MovimentoEstoque> builder)
    {
        builder.ToTable("stock_movements");

        builder.HasKey(movimento => movimento.Id);

        builder.Property(movimento => movimento.Id)
            .HasColumnName("id")
            .HasColumnType("varchar");

        builder.Property(movimento => movimento.ProdutoId)
            .HasColumnName("product_id")
            .HasColumnType("varchar")
            .IsRequired();

        builder.Property(movimento => movimento.Tipo)
            .HasColumnName("type")
            .HasColumnType("text")
            .IsRequired();

        builder.Property(movimento => movimento.Quantidade)
            .HasColumnName("quantity")
            .HasColumnType("integer")
            .IsRequired();

        builder.Property(movimento => movimento.EstoqueAnterior)
            .HasColumnName("previous_stock")
            .HasColumnType("integer")
            .IsRequired();

        builder.Property(movimento => movimento.EstoqueAtual)
            .HasColumnName("current_stock")
            .HasColumnType("integer")
            .IsRequired();

        builder.Property(movimento => movimento.ReferenciaId)
            .HasColumnName("reference_id")
            .HasColumnType("varchar");

        builder.Property(movimento => movimento.Observacao)
            .HasColumnName("observation")
            .HasColumnType("text");

        builder.Property(movimento => movimento.UsuarioId)
            .HasColumnName("user_id")
            .HasColumnType("varchar");

        builder.Property(movimento => movimento.CriadoEm)
            .HasColumnName("created_at")
            .HasColumnType("timestamp with time zone")
            .IsRequired();

        builder.HasIndex(movimento => movimento.ProdutoId);
        builder.HasIndex(movimento => movimento.CriadoEm);
    }
}
