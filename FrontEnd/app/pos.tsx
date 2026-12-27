import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { CreditCard, ShoppingCart } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";

import { AcoesRapidas } from "../componentes/pdv/AcoesRapidas";
import { BarraBalcao, CONSUMIDOR_FINAL } from "../componentes/pdv/BarraBalcao";
import { BuscaUnificada } from "../componentes/pdv/BuscaUnificada";
import { CarrinhoBalcao } from "../componentes/pdv/CarrinhoBalcao";
import { ChipsCategorias } from "../componentes/pdv/ChipsCategorias";
import { GradeProdutosPdv } from "../componentes/pdv/GradeProdutosPdv";
import { useAvisos } from "../componentes/ui/Avisos";
import { api } from "../lib/api";
import { imprimirComprovante } from "../lib/comprovante";
import { chaves } from "../lib/consultas";
import { moeda, paraNumero } from "../lib/formato";
import { useLarguraConteudo } from "../lib/layout";
import {
  buscarProdutoParaEnvio,
  calcularTotaisCarrinho,
  encontrarCategoriaPecas,
  estadoInicialCarrinho,
  filtrarProdutosPdv,
  reducerCarrinhoPdv,
} from "../lib/pdv";
import { tocarSomFinalizacao } from "../lib/som";
import { Cliente, ConfiguracaoLoja, Produto, ResumoCaixa, Venda, Vendedor } from "../lib/tipos";
import { useTema } from "../tema/TemaProvider";
import { espaco, familia, fonte, raio } from "../tema/tokens";

const LARGURA_CARRINHO_DESKTOP = 396;

export default function TelaPdv() {
  const { cores, ehDesktop } = useTema();
  const larguraTotal = useLarguraConteudo();
  const { height: alturaJanela } = useWindowDimensions();
  const { avisar } = useAvisos();
  const clienteConsultas = useQueryClient();
  const router = useRouter();

  const buscaRef = useRef<TextInput>(null);
  const ultimoDescontoRef = useRef<TextInput>(null);

  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("todas");
  const [estadoCarrinho, despachar] = useReducer(reducerCarrinhoPdv, estadoInicialCarrinho);
  const [vendedorId, setVendedorId] = useState<string | null>(null);
  const [clienteId, setClienteId] = useState<string>(CONSUMIDOR_FINAL);
  const [formaPagamento, setFormaPagamento] = useState<string>("Dinheiro");
  const [observacao, setObservacao] = useState("");
  const [valorRecebido, setValorRecebido] = useState("");
  const [folhaCarrinhoAberta, setFolhaCarrinhoAberta] = useState(false);

  const { data: produtos = [], isLoading: carregandoProdutos } = useQuery<Produto[]>({
    queryKey: chaves.produtos,
  });
  const { data: vendedores = [] } = useQuery<Vendedor[]>({ queryKey: chaves.vendedores });
  const { data: clientes = [] } = useQuery<Cliente[]>({ queryKey: chaves.clientes });
  const { data: caixa } = useQuery<ResumoCaixa>({ queryKey: chaves.caixa });
  const { data: configuracao } = useQuery<ConfiguracaoLoja>({ queryKey: chaves.configuracaoLoja });

  useEffect(() => {
    if (!vendedorId && vendedores.length > 0) {
      setVendedorId(vendedores[0].id);
    }
  }, [vendedores, vendedorId]);

  const focarBusca = useCallback(() => {
    requestAnimationFrame(() => {
      buscaRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    focarBusca();
  }, [focarBusca]);

  const registrarVenda = useMutation({
    mutationFn: (dados: unknown) => api.criar<Venda>("/api/vendas", dados),
    onSuccess: () => {
      clienteConsultas.invalidateQueries({ queryKey: chaves.produtos });
      clienteConsultas.invalidateQueries({ queryKey: chaves.vendas });
      clienteConsultas.invalidateQueries({ queryKey: chaves.vendasHoje });
      clienteConsultas.invalidateQueries({ queryKey: ["/api/vendas/periodo"] });
      clienteConsultas.invalidateQueries({ queryKey: chaves.vendedores });
      clienteConsultas.invalidateQueries({ queryKey: chaves.caixa });
    },
  });

  const categorias = useMemo(
    () => ["todas", ...Array.from(new Set(produtos.map((produto) => produto.categoria)))],
    [produtos],
  );

  const filtrados = useMemo(
    () => filtrarProdutosPdv(produtos, busca, categoria),
    [produtos, busca, categoria],
  );

  const { quantidadeItens, subtotal, descontoTotal, total } = useMemo(
    () => calcularTotaisCarrinho(estadoCarrinho.itens),
    [estadoCarrinho.itens],
  );

  const podeFinalizar =
    estadoCarrinho.itens.length > 0 &&
    !registrarVenda.isPending &&
    (formaPagamento !== "Dinheiro" ||
      (Boolean(valorRecebido) && paraNumero(valorRecebido) >= total));

  const adicionarProduto = useCallback(
    (produto: Produto) => {
      despachar({ tipo: "adicionar", produto });
      focarBusca();
    },
    [focarBusca],
  );

  const enviarBusca = useCallback(() => {
    const encontrado = buscarProdutoParaEnvio(produtos, filtrados, busca);
    if (!encontrado) return;

    despachar({ tipo: "adicionar", produto: encontrado });
    setBusca("");
    focarBusca();
  }, [produtos, filtrados, busca, focarBusca]);

  const limparBusca = useCallback(() => {
    setBusca("");
    focarBusca();
  }, [focarBusca]);

  const filtrarPeca = useCallback(() => {
    const catPeca = encontrarCategoriaPecas(categorias);
    if (catPeca) {
      setCategoria(catPeca);
    } else {
      avisar({
        titulo: "Categoria de peças",
        descricao: "Nenhuma categoria de peças encontrada; usando a busca.",
      });
    }
    focarBusca();
  }, [categorias, avisar, focarBusca]);

  const finalizar = useCallback(async () => {
    if (estadoCarrinho.itens.length === 0) return;

    if (formaPagamento === "Dinheiro" && (!valorRecebido || paraNumero(valorRecebido) < total)) {
      avisar({
        titulo: "Valor insuficiente",
        descricao: "Informe o valor recebido igual ou maior que o total.",
        variante: "perigo",
      });
      return;
    }

    try {
      const venda = await registrarVenda.mutateAsync({
        vendedorId,
        formaPagamento,
        observacao,
        itens: estadoCarrinho.itens.map((item) => ({
          produtoId: item.id,
          quantidade: item.quantidade,
          precoUnitario: item.preco,
          desconto: item.desconto,
        })),
      });

      if (configuracao?.somFinalizacao) {
        tocarSomFinalizacao();
      }

      if (configuracao?.impressaoAutomatica !== false) {
        const impresso = await imprimirComprovante(venda, configuracao);
        if (!impresso) {
          avisar({
            titulo: "Impressão bloqueada",
            descricao:
              "O navegador impediu a janela de impressão. Autorize pop-ups ou reimprima em Vendas do Dia.",
            variante: "perigo",
          });
        }
      }

      despachar({ tipo: "limpar" });
      setObservacao("");
      setValorRecebido("");
      setFormaPagamento("Dinheiro");
      setFolhaCarrinhoAberta(false);
      focarBusca();

      avisar({ titulo: "Venda registrada", descricao: `Total ${moeda(venda.total)}` });
    } catch (erro) {
      avisar({
        titulo: "Erro ao finalizar venda",
        descricao: erro instanceof Error ? erro.message : "Tente novamente",
        variante: "perigo",
      });
    }
  }, [
    estadoCarrinho.itens,
    formaPagamento,
    valorRecebido,
    total,
    registrarVenda,
    vendedorId,
    observacao,
    configuracao,
    avisar,
    focarBusca,
  ]);

  useEffect(() => {
    if (Platform.OS !== "web") return;

    const aoPressionarTecla = (evento: KeyboardEvent) => {
      const alvo = evento.target as HTMLElement | null;
      const digitando =
        alvo &&
        (alvo.tagName === "INPUT" ||
          alvo.tagName === "TEXTAREA" ||
          alvo.isContentEditable);

      if (evento.key === "F2" || (evento.key === "/" && !digitando)) {
        evento.preventDefault();
        focarBusca();
        return;
      }

      if (evento.key === "F4") {
        evento.preventDefault();
        if (estadoCarrinho.itens.length > 0) {
          ultimoDescontoRef.current?.focus();
        }
        return;
      }

      if (evento.key === "F9") {
        evento.preventDefault();
        if (podeFinalizar) {
          void finalizar();
        }
        return;
      }

      if (evento.key === "Escape") {
        if (folhaCarrinhoAberta) {
          setFolhaCarrinhoAberta(false);
        } else if (busca) {
          setBusca("");
        }
      }
    };

    window.addEventListener("keydown", aoPressionarTecla);
    return () => window.removeEventListener("keydown", aoPressionarTecla);
  }, [focarBusca, estadoCarrinho.itens.length, podeFinalizar, finalizar, folhaCarrinhoAberta, busca]);

  const larguraEsquerda = ehDesktop
    ? Math.max(320, larguraTotal - LARGURA_CARRINHO_DESKTOP - espaco.lg)
    : larguraTotal;
  const numColunas = ehDesktop ? (larguraEsquerda >= 760 ? 4 : larguraEsquerda >= 540 ? 3 : 2) : 2;
  const larguraItem = Math.max(
    120,
    Math.floor((larguraEsquerda - espaco.sm * (numColunas - 1)) / numColunas),
  );

  const caixaAberto = caixa?.sessaoAtual ? caixa.sessaoAtual.status === "aberta" : undefined;
  const filtroAtivo = Boolean(busca.trim() || categoria !== "todas");

  const propsCarrinho = {
    itens: estadoCarrinho.itens,
    quantidadeItens,
    subtotal,
    descontoTotal,
    total,
    formaPagamento,
    aoMudarFormaPagamento: setFormaPagamento,
    valorRecebido,
    aoMudarValorRecebido: setValorRecebido,
    observacao,
    aoMudarObservacao: setObservacao,
    aoIncrementar: (id: string) => despachar({ tipo: "incrementar", id }),
    aoDecrementar: (id: string) => despachar({ tipo: "decrementar", id }),
    aoRemover: (id: string) => despachar({ tipo: "remover", id }),
    aoMudarDesconto: (id: string, valor: number) => despachar({ tipo: "desconto", id, valor }),
    aoMudarPreco: (id: string, valor: number) => despachar({ tipo: "preco", id, valor }),
    aoLimpar: () => despachar({ tipo: "limpar" }),
    aoFinalizar: finalizar,
    enviando: registrarVenda.isPending,
    podeFinalizar,
    impressaoAutomatica: configuracao?.impressaoAutomatica !== false,
    ultimoDescontoRef,
  };

  return (
    <View
      style={{
        flexDirection: ehDesktop ? "row" : "column",
        gap: espaco.lg,
        height: ehDesktop ? Math.max(540, alturaJanela - 104) : undefined,
      }}
    >
      <View style={{ flex: 1, gap: espaco.sm, minWidth: 0 }}>
        <BarraBalcao
          vendedores={vendedores}
          vendedorId={vendedorId}
          aoMudarVendedor={setVendedorId}
          clientes={clientes}
          clienteId={clienteId}
          aoMudarCliente={setClienteId}
          caixaAberto={caixaAberto}
        />

        <BuscaUnificada
          ref={buscaRef}
          valor={busca}
          aoMudar={setBusca}
          aoEnviar={enviarBusca}
          aoLimpar={limparBusca}
          quantidadeResultados={filtrados.length}
          filtroAtivo={filtroAtivo}
        />

        <AcoesRapidas
          aoFocarProduto={focarBusca}
          aoAbrirServico={() => router.push("/service-orders/new")}
          aoFiltrarPeca={filtrarPeca}
          aoAbrirOs={() => router.push("/service-orders/new")}
        />

        <ChipsCategorias
          categorias={categorias}
          ativa={categoria}
          aoSelecionar={setCategoria}
        />

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: ehDesktop ? espaco.md : 96 }}
          keyboardShouldPersistTaps="handled"
        >
          <GradeProdutosPdv
            produtos={filtrados}
            carregando={carregandoProdutos}
            aoAdicionar={adicionarProduto}
            alertaEstoqueBaixo={configuracao?.alertaEstoqueBaixo !== false}
            larguraItem={larguraItem}
          />
        </ScrollView>
      </View>

      {ehDesktop ? (
        <View style={{ width: LARGURA_CARRINHO_DESKTOP, height: "100%" }}>
          <CarrinhoBalcao {...propsCarrinho} />
        </View>
      ) : (
        <>
          <View
            style={{
              position: Platform.OS === "web" ? ("fixed" as never) : "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              flexDirection: "row",
              alignItems: "center",
              gap: espaco.sm,
              paddingHorizontal: espaco.md,
              paddingVertical: espaco.sm,
              borderTopWidth: 1,
              borderTopColor: cores.borda,
              backgroundColor: cores.cartao,
              zIndex: 20,
            }}
          >
            <Pressable
              testID="button-open-cart-sheet"
              onPress={() => setFolhaCarrinhoAberta(true)}
              style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: espaco.sm }}
            >
              <ShoppingCart size={20} color={cores.primaria} />
              <View>
                <Text
                  style={{
                    color: cores.suaveTexto,
                    fontFamily: familia.principal,
                    fontSize: fonte.xs,
                  }}
                >
                  {`Carrinho (${quantidadeItens})`}
                </Text>
                <Text
                  testID="text-mobile-cart-total"
                  style={{
                    color: cores.texto,
                    fontFamily: familia.mono,
                    fontSize: fonte.md,
                    fontWeight: "700",
                  }}
                >
                  {moeda(total)}
                </Text>
              </View>
            </Pressable>

            <Pressable
              testID="button-mobile-checkout"
              onPress={() => setFolhaCarrinhoAberta(true)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: espaco.xs,
                minHeight: 44,
                paddingHorizontal: espaco.lg,
                borderRadius: raio.medio,
                backgroundColor: cores.primaria,
              }}
            >
              <CreditCard size={16} color={cores.primariaTexto} />
              <Text
                style={{
                  color: cores.primariaTexto,
                  fontFamily: familia.principal,
                  fontSize: fonte.sm,
                  fontWeight: "700",
                }}
              >
                Finalizar
              </Text>
            </Pressable>
          </View>

          <Modal
            visible={folhaCarrinhoAberta}
            transparent
            animationType="slide"
            onRequestClose={() => setFolhaCarrinhoAberta(false)}
          >
            <View
              style={{
                flex: 1,
                backgroundColor: cores.sombra,
                justifyContent: "flex-end",
              }}
            >
              <Pressable
                style={{ flex: 1 }}
                onPress={() => setFolhaCarrinhoAberta(false)}
              />
              <View style={{ height: "86%", paddingHorizontal: espaco.xs, paddingBottom: espaco.xs }}>
                <CarrinhoBalcao
                  {...propsCarrinho}
                  aoFechar={() => setFolhaCarrinhoAberta(false)}
                />
              </View>
            </View>
          </Modal>
        </>
      )}
    </View>
  );
}
