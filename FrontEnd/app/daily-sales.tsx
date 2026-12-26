import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  Calendar,
  CreditCard,
  DollarSign,
  Printer,
  ShoppingCart,
  Smartphone,
  Wallet,
  X,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { useAvisos } from "../componentes/ui/Avisos";
import { Botao } from "../componentes/ui/Botao";
import { AreaTexto, Rotulo } from "../componentes/ui/Campo";
import { Cartao } from "../componentes/ui/Cartao";
import { Dialogo } from "../componentes/ui/Dialogo";
import { Grade } from "../componentes/ui/Grade";
import { Selo } from "../componentes/ui/Selo";
import { CelulaTabela, LinhaTabela, Tabela } from "../componentes/ui/Tabela";
import { SubTitulo, TituloPagina } from "../componentes/ui/TituloPagina";
import { api } from "../lib/api";
import { useAutenticacao } from "../lib/autenticacao";
import { imprimirComprovante } from "../lib/comprovante";
import { chaves } from "../lib/consultas";
import { hora, moeda } from "../lib/formato";
import { colunas, useLarguraConteudo } from "../lib/layout";
import { ehGestao } from "../lib/permissoes";
import { ConfiguracaoLoja, Venda } from "../lib/tipos";
import { useTema } from "../tema/TemaProvider";
import { espaco, fonte, raio } from "../tema/tokens";

export default function TelaVendasDoDia() {
  const { cores, ehDesktop } = useTema();
  const largura = useLarguraConteudo();
  const { avisar } = useAvisos();
  const { usuario } = useAutenticacao();
  const clienteConsultas = useQueryClient();
  const podeCancelar = ehGestao(usuario?.funcao);

  const [formaSelecionada, setFormaSelecionada] = useState<string | null>(null);
  const [vendaParaCancelar, setVendaParaCancelar] = useState<Venda | null>(null);
  const [motivoCancelamento, setMotivoCancelamento] = useState("");

  const { data: vendas = [], isLoading } = useQuery<Venda[]>({ queryKey: chaves.vendasHoje });
  const { data: configuracao } = useQuery<ConfiguracaoLoja>({ queryKey: chaves.configuracaoLoja });

  const cancelarVenda = useMutation({
    mutationFn: ({ id, motivo }: { id: string; motivo: string }) =>
      api.criar<Venda>(`/api/vendas/${id}/cancelar`, { motivo }),
    onSuccess: () => {
      clienteConsultas.invalidateQueries({ queryKey: chaves.vendasHoje });
      clienteConsultas.invalidateQueries({ queryKey: chaves.vendas });
      clienteConsultas.invalidateQueries({ queryKey: ["/api/vendas/periodo"] });
      clienteConsultas.invalidateQueries({ queryKey: chaves.produtos });
      clienteConsultas.invalidateQueries({ queryKey: chaves.vendedores });
      clienteConsultas.invalidateQueries({ queryKey: chaves.caixa });
    },
  });

  const vendasAtivas = useMemo(
    () => vendas.filter((venda) => venda.status !== "Cancelada"),
    [vendas],
  );

  const total = useMemo(
    () => vendasAtivas.reduce((soma, venda) => soma + venda.total, 0),
    [vendasAtivas],
  );

  const porForma = useMemo(
    () =>
      vendasAtivas.reduce<Record<string, number>>((acumulado, venda) => {
        acumulado[venda.formaPagamento] = (acumulado[venda.formaPagamento] ?? 0) + venda.total;
        return acumulado;
      }, {}),
    [vendasAtivas],
  );

  const filtradas = formaSelecionada
    ? vendas.filter((venda) => venda.formaPagamento === formaSelecionada)
    : vendas;

  const formas = [
    { nome: "Crédito", cor: cores.grafico1, icone: CreditCard },
    { nome: "Débito", cor: cores.grafico2, icone: CreditCard },
    { nome: "PIX", cor: cores.grafico3, icone: Smartphone },
    { nome: "Dinheiro", cor: cores.grafico4, icone: Wallet },
  ];

  const dataHoje = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  async function confirmarCancelamento() {
    if (!vendaParaCancelar) {
      return;
    }

    try {
      await cancelarVenda.mutateAsync({
        id: vendaParaCancelar.id,
        motivo: motivoCancelamento.trim() || "Estorno solicitado pela gerência",
      });
      avisar({
        titulo: "Venda estornada",
        descricao: "Estoque devolvido e saída registrada no caixa.",
      });
      setVendaParaCancelar(null);
      setMotivoCancelamento("");
    } catch (erro) {
      avisar({
        titulo: "Erro ao cancelar venda",
        descricao: erro instanceof Error ? erro.message : "Falha ao estornar venda",
        variante: "perigo",
      });
    }
  }

  if (isLoading) {
    return (
      <View style={{ gap: espaco.xl }}>
        <TituloPagina titulo="Vendas do Dia" />
        <Text style={{ color: cores.suaveTexto, fontSize: fonte.base }}>Carregando...</Text>
      </View>
    );
  }

  return (
    <View style={{ gap: espaco.xl }}>
      <View style={{ gap: espaco.xs }}>
        <TituloPagina titulo="Vendas do Dia" />
        <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
          <Calendar size={16} color={cores.suaveTexto} />
          <Text style={{ color: cores.suaveTexto, fontSize: fonte.base }}>{dataHoje}</Text>
        </View>
      </View>

      <Grade colunas={colunas(largura, 320, 2)} largura={largura}>
        {[
          <Pressable key="total" testID="card-total-sales" onPress={() => setFormaSelecionada(null)}>
            <Cartao
              estilo={{
                borderColor: formaSelecionada === null ? cores.primaria : cores.cartaoBorda,
                borderWidth: formaSelecionada === null ? 2 : 1,
              }}
            >
              <ConteudoResumo
                titulo="Total de Vendas"
                valor={moeda(total)}
                destaque
                ativo={formaSelecionada === null}
                icone={<DollarSign size={24} color={cores.primaria} />}
              />
            </Cartao>
          </Pressable>,
          <Cartao key="transacoes" testID="card-total-transactions">
            <ConteudoResumo
              titulo="Transações Ativas"
              valor={String(vendasAtivas.length)}
              icone={<ShoppingCart size={24} color={cores.grafico2} />}
            />
          </Cartao>,
        ]}
      </Grade>

      <View style={{ gap: espaco.lg }}>
        <SubTitulo>Por Forma de Pagamento</SubTitulo>

        <Grade colunas={colunas(largura, 240, 4)} largura={largura}>
          {formas.map((forma) => {
            const selecionada = formaSelecionada === forma.nome;
            const valor = porForma[forma.nome] ?? 0;
            const Icone = forma.icone;

            return (
              <Pressable
                key={forma.nome}
                testID={`card-payment-${forma.nome.toLowerCase()}`}
                onPress={() => setFormaSelecionada(selecionada ? null : forma.nome)}
              >
                <Cartao
                  estilo={{
                    borderColor: selecionada ? cores.primaria : cores.cartaoBorda,
                    borderWidth: selecionada ? 2 : 1,
                  }}
                >
                  <ConteudoResumo
                    titulo={forma.nome}
                    valor={moeda(valor)}
                    ativo={selecionada}
                    percentual={total > 0 ? `${((valor / total) * 100).toFixed(1)}% do total` : "0% do total"}
                    icone={<Icone size={24} color={forma.cor} />}
                  />
                </Cartao>
              </Pressable>
            );
          })}
        </Grade>
      </View>

      <Cartao testID="card-sales-list">
        <View style={{ padding: espaco.xl, gap: espaco.lg }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: espaco.sm,
            }}
          >
            <Text style={{ color: cores.texto, fontSize: fonte.lg, fontWeight: "600" }}>
              {formaSelecionada ? `Vendas em ${formaSelecionada}` : "Lista de Vendas"}
            </Text>
            {formaSelecionada ? (
              <Botao
                testID="button-clear-filter"
                variante="contorno"
                tamanho="pequeno"
                titulo="Limpar Filtro"
                icone={<X size={14} color={cores.texto} />}
                onPress={() => setFormaSelecionada(null)}
              />
            ) : null}
          </View>

          {filtradas.length === 0 ? (
            <View style={{ alignItems: "center", paddingVertical: espaco.xxl, gap: espaco.lg }}>
              <ShoppingCart size={48} color={cores.suaveTexto} />
              <Text style={{ color: cores.suaveTexto, fontSize: fonte.base }}>
                {formaSelecionada
                  ? `Nenhuma venda realizada com ${formaSelecionada} hoje`
                  : "Nenhuma venda realizada hoje"}
              </Text>
            </View>
          ) : (
            <View style={{ borderWidth: 1, borderColor: cores.borda, borderRadius: raio.medio }}>
              <View style={{ paddingHorizontal: espaco.lg }}>
                <Tabela larguraMinima={ehDesktop ? undefined : 620}>
                  <LinhaTabela cabecalho>
                    <CelulaTabela cabecalho proporcao={1.1}>
                      Hora
                    </CelulaTabela>
                    <CelulaTabela cabecalho proporcao={1.8}>
                      Vendedor
                    </CelulaTabela>
                    <CelulaTabela cabecalho proporcao={1.4}>
                      Pagamento
                    </CelulaTabela>
                    <CelulaTabela cabecalho proporcao={1.3}>
                      Status
                    </CelulaTabela>
                    <CelulaTabela cabecalho proporcao={1.4} alinhamento="flex-end">
                      Valor
                    </CelulaTabela>
                    <CelulaTabela cabecalho proporcao={1.2} alinhamento="flex-end">
                      Ações
                    </CelulaTabela>
                  </LinhaTabela>

                  {filtradas.map((venda) => {
                    const cancelada = venda.status === "Cancelada";
                    return (
                      <LinhaTabela key={venda.id} testID={`sale-row-${venda.id}`}>
                        <CelulaTabela proporcao={1.1} estiloTexto={{ fontWeight: "500" }}>
                          {hora(venda.criadoEm)}
                        </CelulaTabela>
                        <CelulaTabela proporcao={1.8}>{venda.vendedorNome ?? "-"}</CelulaTabela>
                        <CelulaTabela proporcao={1.4}>
                          <Selo
                            texto={venda.formaPagamento}
                            variante="contorno"
                            testID={`badge-payment-${venda.id}`}
                          />
                        </CelulaTabela>
                        <CelulaTabela proporcao={1.3}>
                          <Selo
                            texto={cancelada ? "Cancelada" : "Concluída"}
                            variante={cancelada ? "perigo" : "suave"}
                            testID={`badge-status-${venda.id}`}
                          />
                        </CelulaTabela>
                        <CelulaTabela
                          proporcao={1.4}
                          alinhamento="flex-end"
                          estiloTexto={{
                            color: cancelada ? cores.suaveTexto : cores.primaria,
                            fontWeight: "600",
                            textDecorationLine: cancelada ? "line-through" : "none",
                          }}
                        >
                          {moeda(venda.total)}
                        </CelulaTabela>
                        <CelulaTabela proporcao={1.2} alinhamento="flex-end">
                          <View style={{ flexDirection: "row", gap: espaco.xs }}>
                            <Botao
                              testID={`button-reprint-${venda.id}`}
                              variante="fantasma"
                              tamanho="icone"
                              onPress={() => imprimirComprovante(venda, configuracao)}
                              icone={<Printer size={16} color={cores.texto} />}
                            />
                            {podeCancelar && !cancelada ? (
                              <Botao
                                testID={`button-cancel-sale-${venda.id}`}
                                variante="fantasma"
                                tamanho="icone"
                                onPress={() => {
                                  setVendaParaCancelar(venda);
                                  setMotivoCancelamento("");
                                }}
                                icone={<Ban size={16} color={cores.perigo} />}
                              />
                            ) : null}
                          </View>
                        </CelulaTabela>
                      </LinhaTabela>
                    );
                  })}
                </Tabela>
              </View>
            </View>
          )}
        </View>
      </Cartao>

      <Dialogo
        aberto={Boolean(vendaParaCancelar)}
        onFechar={() => setVendaParaCancelar(null)}
        titulo="Cancelar / Estornar Venda"
        descricao={
          vendaParaCancelar
            ? `Confirma o estorno da venda de ${moeda(vendaParaCancelar.total)} (${vendaParaCancelar.formaPagamento})? O estoque será devolvido e uma saída será registrada no caixa.`
            : ""
        }
        testID="dialog-cancel-sale"
        rodape={
          <>
            <Botao
              testID="button-dismiss-cancel-sale"
              variante="contorno"
              titulo="Voltar"
              onPress={() => setVendaParaCancelar(null)}
            />
            <Botao
              testID="button-confirm-cancel-sale"
              variante="perigo"
              titulo="Confirmar Estorno"
              carregando={cancelarVenda.isPending}
              onPress={confirmarCancelamento}
            />
          </>
        }
      >
        <View style={{ gap: espaco.sm }}>
          <Rotulo>Motivo do estorno</Rotulo>
          <AreaTexto
            testID="input-cancel-reason"
            valor={motivoCancelamento}
            onChange={setMotivoCancelamento}
            placeholder="Ex: Devolução do cliente, erro de lançamento..."
          />
        </View>
      </Dialogo>
    </View>
  );
}

function ConteudoResumo({
  titulo,
  valor,
  icone,
  ativo,
  destaque,
  percentual,
}: {
  titulo: string;
  valor: string;
  icone: React.ReactNode;
  ativo?: boolean;
  destaque?: boolean;
  percentual?: string;
}) {
  const { cores } = useTema();

  return (
    <View
      style={{
        padding: espaco.xl,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: espaco.lg,
      }}
    >
      <View style={{ flex: 1, gap: espaco.xs }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
          <Text
            style={{
              color: cores.suaveTexto,
              fontSize: fonte.base,
              fontWeight: "500",
              textTransform: "uppercase",
              letterSpacing: 0.5,
            }}
          >
            {titulo}
          </Text>
          {ativo ? <Selo texto="Ativo" variante="primario" /> : null}
        </View>
        <Text
          style={{
            color: destaque ? cores.primaria : cores.texto,
            fontSize: destaque ? fonte.xxxl : fonte.xxl,
            fontWeight: "700",
          }}
        >
          {valor}
        </Text>
        {percentual ? (
          <Text style={{ color: cores.suaveTexto, fontSize: fonte.base }}>{percentual}</Text>
        ) : null}
      </View>

      <View
        style={{
          height: 48,
          width: 48,
          borderRadius: raio.medio,
          backgroundColor: cores.suave,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icone}
      </View>
    </View>
  );
}
