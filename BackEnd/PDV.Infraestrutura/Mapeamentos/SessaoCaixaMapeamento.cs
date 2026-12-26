using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PDV.Dominio.Entidades;

namespace PDV.Infraestrutura.Mapeamentos;

public class SessaoCaixaMapeamento : IEntityTypeConfiguration<SessaoCaixa>
{
    public void Configure(EntityTypeBuilder<SessaoCaixa> builder)
    {
        builder.ToTable("cash_sessions");

        builder.HasKey(sessao => sessao.Id);

        builder.Property(sessao => sessao.Id)
            .HasColumnName("id")
            .HasColumnType("varchar");

        builder.Property(sessao => sessao.UsuarioAberturaId)
            .HasColumnName("opened_by_user_id")
            .HasColumnType("varchar");

        builder.Property(sessao => sessao.UsuarioFechamentoId)
            .HasColumnName("closed_by_user_id")
            .HasColumnType("varchar");

        builder.Property(sessao => sessao.AbertaEm)
            .HasColumnName("opened_at")
            .HasColumnType("timestamp with time zone")
            .IsRequired();

        builder.Property(sessao => sessao.FechadaEm)
            .HasColumnName("closed_at")
            .HasColumnType("timestamp with time zone");

        builder.Property(sessao => sessao.SaldoInicial)
            .HasColumnName("initial_balance")
            .HasColumnType("numeric(10,2)")
            .IsRequired();

        builder.Property(sessao => sessao.SaldoEsperado)
            .HasColumnName("expected_balance")
            .HasColumnType("numeric(10,2)");

        builder.Property(sessao => sessao.SaldoInformado)
            .HasColumnName("counted_balance")
            .HasColumnType("numeric(10,2)");

        builder.Property(sessao => sessao.Diferenca)
            .HasColumnName("difference")
            .HasColumnType("numeric(10,2)");

        builder.Property(sessao => sessao.Observacao)
            .HasColumnName("observation")
            .HasColumnType("text");

        builder.Property(sessao => sessao.Status)
            .HasColumnName("status")
            .HasColumnType("text")
            .HasDefaultValue(StatusSessaoCaixa.Aberta)
            .IsRequired();

        builder.HasIndex(sessao => sessao.AbertaEm);
        builder.HasIndex(sessao => sessao.Status);
    }
}
