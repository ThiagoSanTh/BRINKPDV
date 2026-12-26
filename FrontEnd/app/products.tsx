import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpDown, History, Package, Pencil, Plus, Search, Tag, Trash2, X } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { useAvisos } from "../componentes/ui/Avisos";
import { Botao } from "../componentes/ui/Botao";
import { AreaTexto, Campo, Rotulo } from "../componentes/ui/Campo";
import { Cartao } from "../componentes/ui/Cartao";
import { Dialogo } from "../componentes/ui/Dialogo";
import { Grade } from "../componentes/ui/Grade";
import { Selo } from "../componentes/ui/Selo";
import { Seletor } from "../componentes/ui/Seletor";
import { CelulaTabela, LinhaTabela, Tabela } from "../componentes/ui/Tabela";
import { TituloPagina } from "../componentes/ui/TituloPagina";
import { api } from "../lib/api";
import { useAutenticacao } from "../lib/autenticacao";
import { chaves } from "../lib/consultas";
import { dataHora, moeda, paraNumero } from "../lib/formato";
import { colunas, useLarguraConteudo } from "../lib/layout";
import { ehGestao } from "../lib/permissoes";
import { ConfiguracaoLoja, MovimentoEstoque, Produto } from "../lib/tipos";
import { useTema } from "../tema/TemaProvider";
import { espaco, fonte, raio } from "../tema/tokens";

type Formulario = {
  sku: string;
  nome: string;
  categoria: string;
  preco: string;
  precoCusto: string;
  estoque: string;
  estoqueMinimo: string;
  codigoBarras: string;
};

const formularioVazio: Formulario = {
  sku: "",
  nome: "",
  categoria: "",
  preco: "",
  precoCusto: "",
  estoque: "",
  estoqueMinimo: "10",
  codigoBarras: "",
};

const rotulosMovimento: Record<string, string> = {
  entrada: "Entrada",
  saida: "Saída",
  ajuste: "Ajuste",
  venda: "Venda PDV",
  estorno_venda: "Estorno Venda",
  os: "Peça em OS",
  estorno_os: "Devolução OS",
};

export default function TelaProdutos() {
  const { cores, ehDesktop } = useTema();
  const largura = useLarguraConteudo();
  const { avisar } = useAvisos();
  const { usuario } = useAutenticacao();
  const clienteConsultas = useQueryClient();
  const gestao = ehGestao(usuario?.funcao);

  const [busca, setBusca] = useState("");
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string | null>(null);
  const [dialogoNovo, setDialogoNovo] = useState(false);
  const [dialogoEditar, setDialogoEditar] = useState(false);
  const [dialogoExcluir, setDialogoExcluir] = useState(false);
  const [dialogoRenomear, setDialogoRenomear] = useState(false);
  const [dialogoAjuste, setDialogoAjuste] = useState(false);
  const [dialogoHistorico, setDialogoHistorico] = useState(false);
  const [tipoAjuste, setTipoAjuste] = useState<string>("entrada");
  const [quantidadeAjuste, setQuantidadeAjuste] = useState("");
  const [observacaoAjuste, setObservacaoAjuste] = useState("");
  const [categoriaRenomear, setCategoriaRenomear] = useState<string | null>(null);
  const [novoNomeCategoria, setNovoNomeCategoria] = useState("");
  const [selecionado, setSelecionado] = useState<Produto | null>(null);
  const [formulario, setFormulario] = useState<Formulario>(formularioVazio);

  const { data: produtos = [] } = useQuery<Produto[]>({ queryKey: chaves.produtos });
  const { data: configuracao } = useQuery<ConfiguracaoLoja>({ queryKey: chaves.configuracaoLoja });
  const { data: movimentos = [], isLoading: carregandoMovimentos } = useQuery<MovimentoEstoque[]>({
    queryKey: chaves.movimentosProduto(selecionado?.id ?? ""),
    enabled: dialogoHistorico && Boolean(selecionado?.id),
  });

  function invalidar() {
    clienteConsultas.invalidateQueries({ queryKey: chaves.produtos });
    if (selecionado?.id) {
      clienteConsultas.invalidateQueries({ queryKey: chaves.movimentosProduto(selecionado.id) });
    }
  }

  const criar = useMutation({
    mutationFn: (dados: unknown) => api.criar<Produto>("/api/produtos", dados),
    onSuccess: invalidar,
  });

  const atualizar = useMutation({
    mutationFn: ({ id, dados }: { id: string; dados: unknown }) =>
      api.atualizar<Produto>(`/api/produtos/${id}`, dados),
    onSuccess: invalidar,
  });

  const excluir = useMutation({
    mutationFn: (id: string) => api.remover(`/api/produtos/${id}`),
    onSuccess: invalidar,
  });

  const ajustarEstoque = useMutation({
    mutationFn: ({ id, dados }: { id: string; dados: { tipo: string; quantidade: number; observacao?: string } }) =>
      api.criar<Produto>(`/api/produtos/${id}/ajuste-estoque`, dados),
    onSuccess: invalidar,
  });

  const renomearCategoria = useMutation({
    mutationFn: (dados: { nomeAtual: string; nomeNovo: string }) =>
      api.atualizar<{ nomeAnterior: string; nomeNovo: string; produtosAtualizados: number }>(
        "/api/produtos/categorias/renomear",
        dados,
      ),
    onSuccess: invalidar,
  });

  const filtrados = useMemo(
    () =>
      produtos.filter((produto) => {
        const termo = busca.toLowerCase();
        const casaBusca =
          produto.nome.toLowerCase().includes(termo) ||
          produto.sku.toLowerCase().includes(termo) ||
          produto.categoria.toLowerCase().includes(termo);
        const casaCategoria =
          !categoriaSelecionada ||
          produto.categoria.trim().toLowerCase() === categoriaSelecionada.toLowerCase();

        return casaBusca && casaCategoria;
      }),
    [produtos, busca, categoriaSelecionada],
  );

  const categorias = useMemo(() => {
    const mapa = produtos.reduce<
      Record<string, { nome: string; quantidade: number; valorTotal: number; estoqueTotal: number }>
    >((acumulado, produto) => {
      const nome = produto.categoria.trim();
      const chave = nome.toLowerCase();

      if (!acumulado[chave]) {
        acumulado[chave] = { nome, quantidade: 0, valorTotal: 0, estoqueTotal: 0 };
      }

      acumulado[chave].quantidade += 1;
      acumulado[chave].valorTotal += produto.preco * produto.estoque;
      acumulado[chave].estoqueTotal += produto.estoque;

      return acumulado;
    }, {});

    return Object.values(mapa).sort((a, b) => b.quantidade - a.quantidade);
  }, [produtos]);

  function corpoFormulario() {
    return {
      sku: formulario.sku,
      nome: formulario.nome,
      categoria: formulario.categoria || "Sem Categoria",
      preco: paraNumero(formulario.preco),
      precoCusto: formulario.precoCusto ? paraNumero(formulario.precoCusto) : 0,
      estoque: formulario.estoque ? Math.trunc(paraNumero(formulario.estoque)) : 0,
      estoqueMinimo: formulario.estoqueMinimo ? Math.max(0, Math.trunc(paraNumero(formulario.estoqueMinimo))) : 10,
      codigoBarras: formulario.codigoBarras || null,
      imagem: selecionado?.imagem ?? null,
    };
  }

  function validar() {
    if (!formulario.sku || !formulario.nome || !formulario.preco) {
      avisar({
        titulo: "Campos obrigatórios faltando",
        descricao: "Preencha: SKU, Nome e Preço de Venda",
        variante: "perigo",
      });
      return false;
    }

    if (paraNumero(formulario.preco) < 0 || paraNumero(formulario.precoCusto) < 0) {
      avisar({
        titulo: "Valores inválidos",
        descricao: "Preços não podem ser negativos",
        variante: "perigo",
      });
      return false;
    }

    return true;
  }

  async function salvarNovo() {
    if (!validar()) {
      return;
    }

    try {
      await criar.mutateAsync(corpoFormulario());
      avisar({ titulo: "Produto cadastrado!", descricao: `${formulario.nome} foi adicionado com sucesso` });
      setDialogoNovo(false);
      setFormulario(formularioVazio);
    } catch (erro) {
      avisar({
        titulo: "Erro ao salvar",
        descricao: erro instanceof Error ? erro.message : "Tente novamente",
        variante: "perigo",
      });
    }
  }

  async function salvarEdicao() {
    if (!selecionado || !validar()) {
      return;
    }

    try {
      await atualizar.mutateAsync({ id: selecionado.id, dados: corpoFormulario() });
      avisar({ titulo: "Produto atualizado!", descricao: `${formulario.nome} foi atualizado com sucesso` });
      setDialogoEditar(false);
      setFormulario(formularioVazio);
      setSelecionado(null);
    } catch (erro) {
      avisar({
        titulo: "Erro ao atualizar",
        descricao: erro instanceof Error ? erro.message : "Tente novamente",
        variante: "perigo",
      });
    }
  }

  async function salvarAjusteEstoque() {
    if (!selecionado) {
      return;
    }

    const qtd = Math.trunc(paraNumero(quantidadeAjuste));
    if ((tipoAjuste !== "ajuste" && qtd <= 0) || (tipoAjuste === "ajuste" && qtd < 0)) {
      avisar({
        titulo: "Quantidade inválida",
        descricao: "Informe uma quantidade válida para o ajuste.",
        variante: "perigo",
      });
      return;
    }

    try {
      const atualizado = await ajustarEstoque.mutateAsync({
        id: selecionado.id,
        dados: {
          tipo: tipoAjuste,
          quantidade: qtd,
          observacao: observacaoAjuste.trim() || undefined,
        },
      });
      setDialogoAjuste(false);
      setQuantidadeAjuste("");
      setObservacaoAjuste("");
      avisar({
        titulo: "Estoque ajustado",
        descricao: `${atualizado.nome}: saldo atual de ${atualizado.estoque} un.`,
      });
    } catch (erro) {
      avisar({
        titulo: "Erro ao ajustar estoque",
        descricao: erro instanceof Error ? erro.message : "Tente novamente",
        variante: "perigo",
      });
    }
  }

  async function confirmarExclusao() {
    if (!selecionado) {
      return;
    }

    try {
      await excluir.mutateAsync(selecionado.id);
      avisar({ titulo: "Produto excluído", descricao: `${selecionado.nome} foi removido do estoque` });
    } catch (erro) {
      avisar({
        titulo: "Erro ao excluir",
        descricao: erro instanceof Error ? erro.message : "Tente novamente",
        variante: "perigo",
      });
    } finally {
      setDialogoExcluir(false);
      setSelecionado(null);
    }
  }

  function abrirRenomear(nome: string) {
    setCategoriaRenomear(nome);
    setNovoNomeCategoria(nome);
    setDialogoRenomear(true);
  }

  async function salvarRenomearCategoria() {
    if (!categoriaRenomear || !novoNomeCategoria.trim()) {
      avisar({
        titulo: "Nome inválido",
        descricao: "Informe o novo nome da categoria.",
        variante: "perigo",
      });
      return;
    }

    try {
      const resultado = await renomearCategoria.mutateAsync({
        nomeAtual: categoriaRenomear,
        nomeNovo: novoNomeCategoria.trim(),
      });

      if (categoriaSelecionada?.toLowerCase() === categoriaRenomear.toLowerCase()) {
        setCategoriaSelecionada(resultado.nomeNovo);
      }

      avisar({
        titulo: "Categoria renomeada",
        descricao: `${resultado.produtosAtualizados} produto(s) atualizado(s).`,
      });
      setDialogoRenomear(false);
      setCategoriaRenomear(null);
      setNovoNomeCategoria("");
    } catch (erro) {
      avisar({
        titulo: "Erro ao renomear",
        descricao: erro instanceof Error ? erro.message : "Tente novamente",
        variante: "perigo",
      });
    }
  }

  const camposFormulario = (prefixo: string, mostrarCodigoBarras: boolean) => (
    <>
      <View style={{ flexDirection: ehDesktop ? "row" : "column", gap: espaco.md }}>
        <View style={{ flex: 1, gap: espaco.sm }}>
          <Rotulo>SKU *</Rotulo>
          <Campo
            testID={`input-${prefixo}sku`}
            valor={formulario.sku}
            onChange={(texto) => setFormulario((atual) => ({ ...atual, sku: texto }))}
            placeholder="ELE-001"
          />
        </View>
        <View style={{ flex: 1, gap: espaco.sm }}>
          <Rotulo>Categoria</Rotulo>
          <Campo
            testID={`input-${prefixo}category`}
            valor={formulario.categoria}
            onChange={(texto) => setFormulario((atual) => ({ ...atual, categoria: texto }))}
            placeholder="Eletrônicos"
          />
        </View>
      </View>

      <View style={{ gap: espaco.sm }}>
        <Rotulo>Nome do Produto *</Rotulo>
        <Campo
          testID={`input-${prefixo}name`}
          valor={formulario.nome}
          onChange={(texto) => setFormulario((atual) => ({ ...atual, nome: texto }))}
          placeholder="Nome do produto"
        />
      </View>

      <View style={{ flexDirection: ehDesktop ? "row" : "column", gap: espaco.md }}>
        <View style={{ flex: 1, gap: espaco.sm }}>
          <Rotulo>Preço de Custo (R$)</Rotulo>
          <Campo
            testID={`input-${prefixo}cost-price`}
            valor={formulario.precoCusto}
            onChange={(texto) => setFormulario((atual) => ({ ...atual, precoCusto: texto }))}
            placeholder="0,00"
            teclado="decimal-pad"
          />
        </View>
        <View style={{ flex: 1, gap: espaco.sm }}>
          <Rotulo>Preço de Venda (R$) *</Rotulo>
          <Campo
            testID={`input-${prefixo}price`}
            valor={formulario.preco}
            onChange={(texto) => setFormulario((atual) => ({ ...atual, preco: texto }))}
            placeholder="0,00"
            teclado="decimal-pad"
          />
        </View>
      </View>

      <View style={{ flexDirection: ehDesktop ? "row" : "column", gap: espaco.md }}>
        <View style={{ flex: 1, gap: espaco.sm }}>
          <Rotulo>{prefixo ? "Estoque" : "Estoque Inicial"}</Rotulo>
          <Campo
            testID={`input-${prefixo}stock`}
            valor={formulario.estoque}
            onChange={(texto) => setFormulario((atual) => ({ ...atual, estoque: texto }))}
            placeholder="0"
            teclado="number-pad"
          />
        </View>
        <View style={{ flex: 1, gap: espaco.sm }}>
          <Rotulo>Estoque Mínimo (alerta)</Rotulo>
          <Campo
            testID={`input-${prefixo}min-stock`}
            valor={formulario.estoqueMinimo}
            onChange={(texto) => setFormulario((atual) => ({ ...atual, estoqueMinimo: texto }))}
            placeholder="10"
            teclado="number-pad"
          />
        </View>
      </View>

      {mostrarCodigoBarras ? (
        <View style={{ gap: espaco.sm }}>
          <Rotulo>Código de Barras</Rotulo>
          <Campo
            testID={`input-${prefixo}barcode`}
            valor={formulario.codigoBarras}
            onChange={(texto) => setFormulario((atual) => ({ ...atual, codigoBarras: texto }))}
            placeholder="7891234567890"
          />
        </View>
      ) : null}
    </>
  );

  return (
    <View style={{ gap: espaco.xl }}>
      <TituloPagina
        titulo="Produtos"
        descricao="Catálogo, estoque mínimo configurável e histórico de movimentações"
        acoes={
          <Botao
            testID="button-add-product"
            titulo="Novo Produto"
            icone={<Plus size={16} color={cores.primariaTexto} />}
            onPress={() => {
              setFormulario(formularioVazio);
              setDialogoNovo(true);
            }}
          />
        }
      />

      {categorias.length > 0 ? (
        <Grade colunas={colunas(largura, 240, 4)} largura={largura} espacamento={espaco.md}>
          {categorias.map((categoria) => {
            const selecionada =
              categoriaSelecionada?.toLowerCase() === categoria.nome.toLowerCase();

            return (
              <Pressable
                key={categoria.nome}
                testID={`card-category-${categoria.nome}`}
                onPress={() => setCategoriaSelecionada(categoria.nome)}
              >
                <Cartao
                  estilo={
                    selecionada
                      ? { borderColor: cores.primaria, borderWidth: 2 }
                      : undefined
                  }
                >
                  <View style={{ padding: espaco.md, gap: espaco.sm }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
                      <View style={{ padding: 6, borderRadius: raio.pequeno, backgroundColor: cores.suave }}>
                        <Tag size={14} color={cores.primaria} />
                      </View>
                      <Text
                        numberOfLines={1}
                        style={{ color: cores.texto, fontSize: fonte.base, fontWeight: "600", flex: 1 }}
                      >
                        {categoria.nome}
                      </Text>
                      <Selo texto={String(categoria.quantidade)} />
                      {gestao ? (
                        <Botao
                          testID={`button-rename-category-${categoria.nome}`}
                          variante="fantasma"
                          tamanho="icone"
                          onPress={() => abrirRenomear(categoria.nome)}
                          icone={<Pencil size={14} color={cores.texto} />}
                        />
                      ) : null}
                    </View>

                    <View style={{ gap: espaco.xs }}>
                      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                        <Text style={{ color: cores.suaveTexto, fontSize: fonte.base }}>Estoque</Text>
                        <Text style={{ color: cores.texto, fontSize: fonte.base, fontWeight: "500" }}>
                          {`${categoria.estoqueTotal} un.`}
                        </Text>
                      </View>
                      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                        <Text style={{ color: cores.suaveTexto, fontSize: fonte.base }}>Valor Total</Text>
                        <Text style={{ color: cores.primaria, fontSize: fonte.base, fontWeight: "600" }}>
                          {moeda(categoria.valorTotal)}
                        </Text>
                      </View>
                    </View>
                  </View>
                </Cartao>
              </Pressable>
            );
          })}
        </Grade>
      ) : null}

      {categoriaSelecionada ? (
        <Cartao testID="banner-category-filter">
          <View
            style={{
              padding: espaco.md,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: espaco.md,
            }}
          >
            <View style={{ flex: 1, gap: espaco.xs }}>
              <Text style={{ color: cores.texto, fontSize: fonte.base, fontWeight: "600" }}>
                Categoria: {categoriaSelecionada}
              </Text>
              <Text style={{ color: cores.suaveTexto, fontSize: fonte.sm }}>
                {filtrados.length} produto(s) encontrado(s)
              </Text>
            </View>
            <Botao
              testID="button-clear-category-filter"
              variante="contorno"
              titulo="Limpar filtro"
              icone={<X size={16} color={cores.texto} />}
              onPress={() => setCategoriaSelecionada(null)}
            />
          </View>
        </Cartao>
      ) : null}

      <Cartao>
        <View style={{ padding: espaco.xl, gap: espaco.xl }}>
          <Campo
            testID="input-product-search"
            valor={busca}
            onChange={setBusca}
            placeholder="Buscar por nome, SKU ou categoria..."
            iconeEsquerda={<Search size={16} color={cores.suaveTexto} />}
          />

          <View style={{ borderWidth: 1, borderColor: cores.borda, borderRadius: raio.medio }}>
            <View style={{ paddingHorizontal: espaco.lg }}>
              <Tabela larguraMinima={ehDesktop ? 980 : 840}>
                <LinhaTabela cabecalho>
                  <CelulaTabela cabecalho proporcao={1.2}>
                    SKU
                  </CelulaTabela>
                  <CelulaTabela cabecalho proporcao={2.3}>
                    Produto
                  </CelulaTabela>
                  <CelulaTabela cabecalho proporcao={1.5}>
                    Categoria
                  </CelulaTabela>
                  <CelulaTabela cabecalho proporcao={1.2}>
                    Preço Custo
                  </CelulaTabela>
                  <CelulaTabela cabecalho proporcao={1.2}>
                    Preço Venda
                  </CelulaTabela>
                  <CelulaTabela cabecalho proporcao={1}>
                    Margem
                  </CelulaTabela>
                  <CelulaTabela cabecalho proporcao={1.1}>
                    Estoque
                  </CelulaTabela>
                  <CelulaTabela cabecalho proporcao={1.8}>
                    Ações
                  </CelulaTabela>
                </LinhaTabela>

                {filtrados.map((produto) => {
                  const custo = produto.precoCusto ?? 0;
                  const margem = custo > 0 ? ((produto.preco - custo) / custo) * 100 : 0;

                  return (
                    <LinhaTabela key={produto.id} testID={`row-product-${produto.id}`}>
                      <CelulaTabela proporcao={1.2}>{produto.sku}</CelulaTabela>
                      <CelulaTabela proporcao={2.3} estiloTexto={{ fontWeight: "500" }}>
                        {produto.nome}
                      </CelulaTabela>
                      <CelulaTabela proporcao={1.5}>
                        <Selo texto={produto.categoria} />
                      </CelulaTabela>
                      <CelulaTabela proporcao={1.2} estiloTexto={{ color: cores.suaveTexto }}>
                        {moeda(custo)}
                      </CelulaTabela>
                      <CelulaTabela proporcao={1.2} estiloTexto={{ fontWeight: "600" }}>
                        {moeda(produto.preco)}
                      </CelulaTabela>
                      <CelulaTabela proporcao={1}>
                        {custo > 0 ? (
                          <Selo
                            texto={`${margem.toFixed(1)}%`}
                            variante={margem >= 30 ? "primario" : margem >= 0 ? "suave" : "perigo"}
                          />
                        ) : (
                          <Text style={{ color: cores.suaveTexto, fontSize: fonte.base }}>-</Text>
                        )}
                      </CelulaTabela>
                      <CelulaTabela proporcao={1.1}>
                        {configuracao?.alertaEstoqueBaixo !== false && produto.estoqueBaixo ? (
                          <Selo texto={`${produto.estoque} (mín ${produto.estoqueMinimo ?? 10})`} variante="perigo" />
                        ) : (
                          <Text style={{ color: cores.texto, fontSize: fonte.base, fontWeight: "500" }}>
                            {produto.estoque}
                          </Text>
                        )}
                      </CelulaTabela>
                      <CelulaTabela proporcao={1.8}>
                        <View style={{ flexDirection: "row", gap: espaco.xs, justifyContent: "center" }}>
                          {gestao ? (
                            <Botao
                              testID={`button-adjust-stock-${produto.id}`}
                              variante="fantasma"
                              tamanho="icone"
                              onPress={() => {
                                setSelecionado(produto);
                                setTipoAjuste("entrada");
                                setQuantidadeAjuste("");
                                setObservacaoAjuste("");
                                setDialogoAjuste(true);
                              }}
                              icone={<ArrowUpDown size={16} color={cores.texto} />}
                            />
                          ) : null}
                          <Botao
                            testID={`button-stock-history-${produto.id}`}
                            variante="fantasma"
                            tamanho="icone"
                            onPress={() => {
                              setSelecionado(produto);
                              setDialogoHistorico(true);
                            }}
                            icone={<History size={16} color={cores.texto} />}
                          />
                          <Botao
                            testID={`button-edit-${produto.id}`}
                            variante="fantasma"
                            tamanho="icone"
                            onPress={() => {
                              setSelecionado(produto);
                              setFormulario({
                                sku: produto.sku,
                                nome: produto.nome,
                                categoria: produto.categoria,
                                preco: String(produto.preco),
                                precoCusto: produto.precoCusto ? String(produto.precoCusto) : "",
                                estoque: String(produto.estoque),
                                estoqueMinimo: String(produto.estoqueMinimo ?? 10),
                                codigoBarras: produto.codigoBarras ?? "",
                              });
                              setDialogoEditar(true);
                            }}
                            icone={<Pencil size={16} color={cores.texto} />}
                          />
                          <Botao
                            testID={`button-delete-${produto.id}`}
                            variante="fantasma"
                            tamanho="icone"
                            onPress={() => {
                              setSelecionado(produto);
                              setDialogoExcluir(true);
                            }}
                            icone={<Trash2 size={16} color={cores.texto} />}
                          />
                        </View>
                      </CelulaTabela>
                    </LinhaTabela>
                  );
                })}
              </Tabela>
            </View>
          </View>

          {filtrados.length === 0 ? (
            <View style={{ alignItems: "center", paddingVertical: espaco.xxl, gap: espaco.lg }}>
              <Package size={48} color={cores.suaveTexto} />
              <Text style={{ color: cores.suaveTexto, fontSize: fonte.base }}>Nenhum produto encontrado</Text>
            </View>
          ) : null}
        </View>
      </Cartao>

      <Dialogo
        aberto={dialogoNovo}
        onFechar={() => setDialogoNovo(false)}
        titulo="Novo Produto"
        testID="dialog-new-product"
        rodape={
          <>
            <Botao variante="contorno" titulo="Cancelar" onPress={() => setDialogoNovo(false)} />
            <Botao
              testID="button-save-product"
              titulo="Salvar Produto"
              carregando={criar.isPending}
              onPress={salvarNovo}
            />
          </>
        }
      >
        {camposFormulario("", false)}
      </Dialogo>

      <Dialogo
        aberto={dialogoEditar}
        onFechar={() => setDialogoEditar(false)}
        titulo="Editar Produto"
        testID="dialog-edit-product"
        rodape={
          <>
            <Botao variante="contorno" titulo="Cancelar" onPress={() => setDialogoEditar(false)} />
            <Botao
              testID="button-update-product"
              titulo="Atualizar Produto"
              carregando={atualizar.isPending}
              onPress={salvarEdicao}
            />
          </>
        }
      >
        {camposFormulario("edit-", true)}
      </Dialogo>

      <Dialogo
        aberto={dialogoAjuste}
        onFechar={() => setDialogoAjuste(false)}
        titulo={`Ajustar Estoque — ${selecionado?.nome ?? ""}`}
        descricao={`Estoque atual: ${selecionado?.estoque ?? 0} un.`}
        testID="dialog-adjust-stock"
        rodape={
          <>
            <Botao variante="contorno" titulo="Cancelar" onPress={() => setDialogoAjuste(false)} />
            <Botao
              testID="button-confirm-adjust-stock"
              titulo="Confirmar Ajuste"
              carregando={ajustarEstoque.isPending}
              onPress={salvarAjusteEstoque}
            />
          </>
        }
      >
        <View style={{ gap: espaco.sm }}>
          <Rotulo>Tipo de movimentação</Rotulo>
          <Seletor
            testID="select-stock-adjust-type"
            valor={tipoAjuste}
            onChange={setTipoAjuste}
            opcoes={[
              { valor: "entrada", rotulo: "Entrada (compra / reposição)" },
              { valor: "saida", rotulo: "Saída (perda / avaria)" },
              { valor: "ajuste", rotulo: "Ajuste exato (inventário)" },
            ]}
          />
        </View>
        <View style={{ gap: espaco.sm }}>
          <Rotulo>
            {tipoAjuste === "ajuste" ? "Novo saldo em estoque" : "Quantidade"}
          </Rotulo>
          <Campo
            testID="input-stock-adjust-qty"
            valor={quantidadeAjuste}
            onChange={setQuantidadeAjuste}
            placeholder="0"
            teclado="number-pad"
          />
        </View>
        <View style={{ gap: espaco.sm }}>
          <Rotulo>Observação / Nota Fiscal</Rotulo>
          <AreaTexto
            testID="input-stock-adjust-obs"
            valor={observacaoAjuste}
            onChange={setObservacaoAjuste}
            placeholder="Ex: Compra NF 452, contagem de inventário..."
          />
        </View>
      </Dialogo>

      <Dialogo
        aberto={dialogoHistorico}
        onFechar={() => setDialogoHistorico(false)}
        titulo={`Histórico — ${selecionado?.nome ?? ""}`}
        descricao="Registro auditável de entradas, saídas, vendas, OS e ajustes"
        testID="dialog-stock-history"
        rodape={
          <Botao variante="contorno" titulo="Fechar" onPress={() => setDialogoHistorico(false)} />
        }
      >
        {carregandoMovimentos ? (
          <Text style={{ color: cores.suaveTexto }}>Carregando histórico...</Text>
        ) : movimentos.length === 0 ? (
          <Text style={{ color: cores.suaveTexto }}>Nenhuma movimentação registrada para este produto.</Text>
        ) : (
          <View style={{ gap: espaco.sm }}>
            {movimentos.slice(0, 30).map((mov) => (
              <View
                key={mov.id}
                style={{
                  borderWidth: 1,
                  borderColor: cores.borda,
                  borderRadius: raio.medio,
                  padding: espaco.md,
                  gap: espaco.xs,
                }}
              >
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Selo
                    texto={rotulosMovimento[mov.tipo] ?? mov.tipo}
                    variante={mov.quantidade >= 0 ? "primario" : "perigo"}
                  />
                  <Text style={{ color: cores.suaveTexto, fontSize: fonte.xs }}>
                    {dataHora(mov.criadoEm)}
                  </Text>
                </View>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Text
                    style={{
                      color: mov.quantidade >= 0 ? cores.grafico2 : cores.perigo,
                      fontWeight: "700",
                      fontSize: fonte.base,
                    }}
                  >
                    {mov.quantidade > 0 ? `+${mov.quantidade}` : String(mov.quantidade)} un.
                  </Text>
                  <Text style={{ color: cores.texto, fontSize: fonte.sm }}>
                    {`${mov.estoqueAnterior} → ${mov.estoqueAtual} un.`}
                  </Text>
                </View>
                {mov.observacao ? (
                  <Text style={{ color: cores.suaveTexto, fontSize: fonte.xs }}>{mov.observacao}</Text>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </Dialogo>

      <Dialogo
        aberto={dialogoExcluir}
        onFechar={() => setDialogoExcluir(false)}
        titulo="Confirmar Exclusão"
        descricao={`Tem certeza que deseja excluir o produto ${selecionado?.nome ?? ""}?`}
        testID="dialog-delete-product"
        rodape={
          <>
            <Botao variante="contorno" titulo="Cancelar" onPress={() => setDialogoExcluir(false)} />
            <Botao
              testID="button-confirm-delete"
              variante="perigo"
              titulo="Excluir"
              carregando={excluir.isPending}
              onPress={confirmarExclusao}
            />
          </>
        }
      />

      <Dialogo
        aberto={dialogoRenomear}
        onFechar={() => setDialogoRenomear(false)}
        titulo="Renomear Categoria"
        descricao={`Altere o nome da categoria "${categoriaRenomear ?? ""}". Todos os produtos serão atualizados.`}
        testID="dialog-rename-category"
        rodape={
          <>
            <Botao variante="contorno" titulo="Cancelar" onPress={() => setDialogoRenomear(false)} />
            <Botao
              testID="button-save-rename-category"
              titulo="Salvar"
              carregando={renomearCategoria.isPending}
              onPress={salvarRenomearCategoria}
            />
          </>
        }
      >
        <View style={{ gap: espaco.sm }}>
          <Rotulo>Novo nome</Rotulo>
          <Campo
            testID="input-rename-category"
            valor={novoNomeCategoria}
            onChange={setNovoNomeCategoria}
            placeholder="Nome da categoria"
          />
        </View>
      </Dialogo>
    </View>
  );
}
