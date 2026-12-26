import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Plus, Trash2 } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";

import { useAvisos } from "../../componentes/ui/Avisos";
import { Botao } from "../../componentes/ui/Botao";
import { AreaTexto, Campo, Rotulo } from "../../componentes/ui/Campo";
import { Cartao } from "../../componentes/ui/Cartao";
import { Dialogo } from "../../componentes/ui/Dialogo";
import { Selo } from "../../componentes/ui/Selo";
import { Seletor } from "../../componentes/ui/Seletor";
import { TituloPagina } from "../../componentes/ui/TituloPagina";
import { api } from "../../lib/api";
import { useAutenticacao } from "../../lib/autenticacao";
import { chaves } from "../../lib/consultas";
import { moeda, paraNumero } from "../../lib/formato";
import {
  Cliente,
  OrdemServico,
  Produto,
  Servico,
  Usuario,
  estadosAparelho,
  formasPagamento,
  marcasAparelho,
  prioridadesOrdemServico,
  statusOrdemServico,
  tiposAparelho,
} from "../../lib/tipos";
import { useTema } from "../../tema/TemaProvider";
import { espaco, fonte, raio } from "../../tema/tokens";

type ItemFormulario = {
  servicoId: string;
  nome: string;
  descricao: string | null;
  valorCobrado: string;
};

type ItemPecaFormulario = {
  produtoId: string;
  nome: string;
  quantidade: string;
  precoUnitario: string;
  estoqueDisponivel: number;
  estoqueBaixado: boolean;
};

export default function TelaNovaOrdemServico() {
  const { cores, ehDesktop } = useTema();
  const { avisar } = useAvisos();
  const { usuario } = useAutenticacao();
  const roteador = useRouter();
  const clienteConsultas = useQueryClient();
  const { clienteId: clienteIdParam, id: idParam } = useLocalSearchParams<{
    clienteId?: string;
    id?: string;
  }>();
  const idEdicao = Array.isArray(idParam) ? idParam[0] : idParam;
  const editando = Boolean(idEdicao);

  const { data: clientes = [] } = useQuery<Cliente[]>({ queryKey: chaves.clientes });
  const { data: servicos = [] } = useQuery<Servico[]>({ queryKey: chaves.servicos });
  const { data: produtos = [] } = useQuery<Produto[]>({ queryKey: chaves.produtos });
  const { data: tecnicos = [] } = useQuery<Usuario[]>({ queryKey: chaves.tecnicos });
  const { data: ordemAtual } = useQuery<OrdemServico>({
    queryKey: ["/api/ordens-servico/", idEdicao],
    enabled: editando,
  });

  const [modoCliente, setModoCliente] = useState<"existente" | "novo">("existente");
  const [clienteId, setClienteId] = useState<string | null>(null);
  const [nomeCliente, setNomeCliente] = useState("");
  const [telefoneCliente, setTelefoneCliente] = useState("");
  const [tipoAparelho, setTipoAparelho] = useState<string>("Smartphone");
  const [marca, setMarca] = useState<string>("Samsung");
  const [marcaOutra, setMarcaOutra] = useState("");
  const [modelo, setModelo] = useState("");
  const [estadoAparelho, setEstadoAparelho] = useState<string>("Bom");
  const [problema, setProblema] = useState("");
  const [prioridade, setPrioridade] = useState<string>("Média");
  const [status, setStatus] = useState<string>("Orçamento");
  const [prazo, setPrazo] = useState("");
  const [valor, setValor] = useState("");
  const [formaPagamento, setFormaPagamento] = useState<string>("__nenhuma__");
  const [tecnicoUsuarioId, setTecnicoUsuarioId] = useState<string>("__nenhum__");
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [servicoSelecionado, setServicoSelecionado] = useState<string | null>(null);
  const [itensServico, setItensServico] = useState<ItemFormulario[]>([]);
  const [produtoSelecionado, setProdutoSelecionado] = useState<string | null>(null);
  const [itensPeca, setItensPeca] = useState<ItemPecaFormulario[]>([]);

  useEffect(() => {
    const id = Array.isArray(clienteIdParam) ? clienteIdParam[0] : clienteIdParam;

    if (id && !editando) {
      setModoCliente("existente");
      setClienteId(id);
    }
  }, [clienteIdParam, editando]);

  useEffect(() => {
    if (!editando && usuario?.funcao === "Técnico" && tecnicoUsuarioId === "__nenhum__") {
      setTecnicoUsuarioId(usuario.id);
    }
  }, [editando, usuario, tecnicoUsuarioId]);

  useEffect(() => {
    if (editando || clienteId || clientes.length === 0) {
      return;
    }

    setClienteId(clientes[0].id);
  }, [clientes, clienteId, editando]);

  useEffect(() => {
    if (!ordemAtual) {
      return;
    }

    const marcaLista = marcasAparelho.includes(ordemAtual.marca as (typeof marcasAparelho)[number]);
    setClienteId(ordemAtual.clienteId);
    setNomeCliente(ordemAtual.cliente);
    setTelefoneCliente(ordemAtual.contatoCliente);
    setModoCliente("novo");
    setTipoAparelho(ordemAtual.tipoAparelho || "Smartphone");
    setMarca(marcaLista ? ordemAtual.marca : "Outra");
    setMarcaOutra(marcaLista ? "" : ordemAtual.marca);
    setModelo(ordemAtual.modelo);
    setEstadoAparelho(ordemAtual.estadoAparelho || "Bom");
    setProblema(ordemAtual.problema);
    setPrioridade(ordemAtual.prioridade);
    setStatus(ordemAtual.status);
    setPrazo(ordemAtual.prazo?.slice(0, 10) ?? "");
    setValor(String(ordemAtual.valor ?? 0).replace(".", ","));
    setFormaPagamento(ordemAtual.formaPagamento || "__nenhuma__");
    setTecnicoUsuarioId(ordemAtual.tecnicoUsuarioId || "__nenhum__");
    setItensServico(
      (ordemAtual.itensServico ?? []).map((item) => ({
        servicoId: item.servicoId,
        nome: item.nome,
        descricao: item.descricao,
        valorCobrado: String(item.valorCobrado).replace(".", ","),
      })),
    );
    setItensPeca(
      (ordemAtual.itensPeca ?? []).map((item) => {
        const cadastro = produtos.find((p) => p.id === item.produtoId);
        return {
          produtoId: item.produtoId,
          nome: item.nome,
          quantidade: String(item.quantidade),
          precoUnitario: String(item.precoUnitario).replace(".", ","),
          estoqueDisponivel: cadastro?.estoque ?? 0,
          estoqueBaixado: item.estoqueBaixado,
        };
      }),
    );
  }, [ordemAtual, produtos]);

  const opcoesServicos = useMemo(
    () =>
      servicos
        .filter((servico) => servico.ativo)
        .map((servico) => ({ valor: servico.id, rotulo: servico.nome })),
    [servicos],
  );

  const opcoesProdutos = useMemo(
    () =>
      produtos.map((produto) => ({
        valor: produto.id,
        rotulo: `${produto.nome} (Est: ${produto.estoque}) — ${moeda(produto.preco)}`,
      })),
    [produtos],
  );

  const opcoesTecnicos = useMemo(
    () => [
      { valor: "__nenhum__", rotulo: "Não atribuído" },
      ...tecnicos.map((tec) => ({ valor: tec.id, rotulo: `${tec.nomeUsuario} (${tec.funcao})` })),
    ],
    [tecnicos],
  );

  const opcoesPagamento = useMemo(
    () => [
      { valor: "__nenhuma__", rotulo: "Definir na entrega" },
      ...formasPagamento.map((f) => ({ valor: f, rotulo: f })),
    ],
    [],
  );

  const totalItensServico = useMemo(
    () => itensServico.reduce((soma, item) => soma + paraNumero(item.valorCobrado || "0"), 0),
    [itensServico],
  );

  const totalItensPeca = useMemo(
    () =>
      itensPeca.reduce((soma, item) => {
        const qtd = Math.max(1, Math.floor(paraNumero(item.quantidade || "1")));
        return soma + qtd * paraNumero(item.precoUnitario || "0");
      }, 0),
    [itensPeca],
  );

  const temItens = itensServico.length > 0 || itensPeca.length > 0;
  const valorCalculado = temItens ? totalItensServico + totalItensPeca : paraNumero(valor);

  const opcoesClientes = useMemo(
    () => clientes.map((cliente) => ({ valor: cliente.id, rotulo: `${cliente.nome} — ${cliente.telefone}` })),
    [clientes],
  );

  function invalidarConsultas() {
    clienteConsultas.invalidateQueries({ queryKey: chaves.ordensServico });
    clienteConsultas.invalidateQueries({ queryKey: chaves.clientes });
    clienteConsultas.invalidateQueries({ queryKey: chaves.produtos });
    clienteConsultas.invalidateQueries({ queryKey: chaves.caixa });
  }

  const criar = useMutation({
    mutationFn: (dados: unknown) => api.criar<OrdemServico>("/api/ordens-servico", dados),
    onSuccess: invalidarConsultas,
  });

  const atualizar = useMutation({
    mutationFn: (dados: unknown) => api.atualizar<OrdemServico>(`/api/ordens-servico/${idEdicao}`, dados),
    onSuccess: invalidarConsultas,
  });

  const excluir = useMutation({
    mutationFn: () => api.remover(`/api/ordens-servico/${idEdicao}`),
    onSuccess: invalidarConsultas,
  });

  function preencherCliente(id: string) {
    setClienteId(id);
    const cliente = clientes.find((item) => item.id === id);

    if (cliente) {
      setNomeCliente(cliente.nome);
      setTelefoneCliente(cliente.telefone);
    }
  }

  function adicionarServico() {
    if (!servicoSelecionado) {
      avisar({
        titulo: "Selecione um serviço",
        descricao: "Escolha um serviço do catálogo para adicionar.",
        variante: "perigo",
      });
      return;
    }

    const servico = servicos.find((item) => item.id === servicoSelecionado);

    if (!servico) {
      return;
    }

    if (itensServico.some((item) => item.servicoId === servico.id)) {
      avisar({
        titulo: "Serviço já adicionado",
        descricao: "Este serviço já está na ordem.",
        variante: "perigo",
      });
      return;
    }

    const valorSugerido =
      servico.precoPadrao != null ? String(servico.precoPadrao).replace(".", ",") : "";

    setItensServico((atual) => [
      ...atual,
      {
        servicoId: servico.id,
        nome: servico.nome,
        descricao: servico.descricao,
        valorCobrado: valorSugerido,
      },
    ]);
    setServicoSelecionado(null);
  }

  function removerItem(servicoId: string) {
    setItensServico((atual) => atual.filter((item) => item.servicoId !== servicoId));
  }

  function atualizarValorItem(servicoId: string, valorCobrado: string) {
    setItensServico((atual) =>
      atual.map((item) => (item.servicoId === servicoId ? { ...item, valorCobrado } : item)),
    );
  }

  function adicionarPeca() {
    if (!produtoSelecionado) {
      avisar({
        titulo: "Selecione uma peça",
        descricao: "Escolha um produto do estoque para adicionar à OS.",
        variante: "perigo",
      });
      return;
    }

    const produto = produtos.find((item) => item.id === produtoSelecionado);
    if (!produto) {
      return;
    }

    if (itensPeca.some((item) => item.produtoId === produto.id)) {
      avisar({
        titulo: "Peça já adicionada",
        descricao: "Altere a quantidade diretamente no item já adicionado.",
        variante: "perigo",
      });
      return;
    }

    setItensPeca((atual) => [
      ...atual,
      {
        produtoId: produto.id,
        nome: produto.nome,
        quantidade: "1",
        precoUnitario: String(produto.preco).replace(".", ","),
        estoqueDisponivel: produto.estoque,
        estoqueBaixado: false,
      },
    ]);
    setProdutoSelecionado(null);
  }

  function removerPeca(produtoId: string) {
    setItensPeca((atual) => atual.filter((item) => item.produtoId !== produtoId));
  }

  function atualizarPeca(produtoId: string, campo: "quantidade" | "precoUnitario", novoValor: string) {
    setItensPeca((atual) =>
      atual.map((item) => (item.produtoId === produtoId ? { ...item, [campo]: novoValor } : item)),
    );
  }

  function montarPayload() {
    const marcaFinal = marca === "Outra" ? marcaOutra.trim() : marca;
    const itensPayload = itensServico.map((item) => ({
      servicoId: item.servicoId,
      nome: item.nome,
      descricao: item.descricao,
      valorCobrado: paraNumero(item.valorCobrado || "0"),
    }));

    const pecasPayload = itensPeca.map((item) => ({
      produtoId: item.produtoId,
      nome: item.nome,
      quantidade: Math.max(1, Math.floor(paraNumero(item.quantidade || "1"))),
      precoUnitario: paraNumero(item.precoUnitario || "0"),
    }));

    return {
      clienteId: clienteId || null,
      cliente: nomeCliente.trim() || undefined,
      contatoCliente: telefoneCliente.trim() || undefined,
      tipoAparelho,
      marca: marcaFinal,
      modelo: modelo.trim(),
      estadoAparelho,
      problema: problema.trim(),
      prioridade,
      status,
      valor: valorCalculado,
      prazo: prazo || null,
      formaPagamento: formaPagamento === "__nenhuma__" ? null : formaPagamento,
      tecnicoUsuarioId: tecnicoUsuarioId === "__nenhum__" ? "" : tecnicoUsuarioId,
      itensServico: itensPayload,
      itensPeca: pecasPayload,
    };
  }

  async function salvar() {
    const marcaFinal = marca === "Outra" ? marcaOutra.trim() : marca;
    const usandoCadastro = !editando && modoCliente === "existente";

    if (usandoCadastro && !clienteId) {
      avisar({
        titulo: "Cliente obrigatório",
        descricao: "Selecione um cliente ou cadastre um novo.",
        variante: "perigo",
      });
      return;
    }

    if ((!usandoCadastro || editando) && (!nomeCliente.trim() || !telefoneCliente.trim())) {
      avisar({
        titulo: "Cliente obrigatório",
        descricao: "Preencha nome e telefone do cliente.",
        variante: "perigo",
      });
      return;
    }

    if (!marcaFinal || !modelo.trim() || !problema.trim()) {
      avisar({
        titulo: "Campos obrigatórios faltando",
        descricao: "Preencha marca, modelo e defeito.",
        variante: "perigo",
      });
      return;
    }

    try {
      const dados = montarPayload();

      if (editando) {
        const ordem = await atualizar.mutateAsync(dados);
        avisar({ titulo: "Ordem atualizada", descricao: `${ordem.numero} foi salva.` });
      } else {
        const ordem = await criar.mutateAsync(
          usandoCadastro
            ? { ...dados, cliente: undefined, contatoCliente: undefined }
            : { ...dados, clienteId: null },
        );
        avisar({ titulo: "Ordem de Serviço criada", descricao: `${ordem.numero} foi salva com sucesso.` });
      }

      roteador.replace("/service-orders");
    } catch (erro) {
      avisar({
        titulo: editando ? "Erro ao atualizar ordem" : "Erro ao criar ordem",
        descricao: erro instanceof Error ? erro.message : "Não foi possível salvar a ordem de serviço.",
        variante: "perigo",
      });
    }
  }

  async function confirmarRemocao() {
    try {
      await excluir.mutateAsync();
      setConfirmarExclusao(false);
      avisar({ titulo: "Ordem excluída", descricao: "A OS foi removida." });
      roteador.replace("/service-orders");
    } catch (erro) {
      avisar({
        titulo: "Erro ao excluir",
        descricao: erro instanceof Error ? erro.message : "Não foi possível excluir a ordem.",
        variante: "perigo",
      });
    }
  }

  const salvando = criar.isPending || atualizar.isPending;

  return (
    <View style={{ gap: espaco.xl }}>
      <TituloPagina
        titulo={editando ? "Editar Ordem de Serviço" : "Nova Ordem de Serviço"}
        descricao={
          editando
            ? "Altere qualquer informação da OS, peças, técnico e pagamento"
            : "Cadastro de manutenção — mão de obra, peças do estoque e responsável"
        }
        acoes={
          <Botao
            testID="button-back-service-orders"
            variante="contorno"
            titulo="Voltar"
            icone={<ArrowLeft size={16} color={cores.texto} />}
            onPress={() => roteador.back()}
          />
        }
      />

      <Cartao>
        <View style={{ padding: espaco.xl, gap: espaco.lg }}>
          <Text style={{ color: cores.texto, fontSize: fonte.lg, fontWeight: "600" }}>Cliente</Text>

          {editando ? (
            <>
              {clientes.length > 0 ? (
                <View style={{ gap: espaco.sm }}>
                  <Rotulo>Carregar cliente cadastrado</Rotulo>
                  <Seletor
                    testID="select-client"
                    valor={clienteId}
                    onChange={preencherCliente}
                    opcoes={opcoesClientes}
                    placeholder="Manter os dados atuais"
                  />
                </View>
              ) : null}
              <View style={{ flexDirection: ehDesktop ? "row" : "column", gap: espaco.md }}>
                <View style={{ flex: 1, gap: espaco.sm }}>
                  <Rotulo>Nome *</Rotulo>
                  <Campo
                    testID="input-customer"
                    valor={nomeCliente}
                    onChange={setNomeCliente}
                    placeholder="Nome do cliente"
                  />
                </View>
                <View style={{ flex: 1, gap: espaco.sm }}>
                  <Rotulo>Telefone *</Rotulo>
                  <Campo
                    testID="input-customer-contact"
                    valor={telefoneCliente}
                    onChange={setTelefoneCliente}
                    placeholder="(11) 98765-4321"
                    teclado="phone-pad"
                  />
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={{ flexDirection: "row", gap: espaco.sm, flexWrap: "wrap" }}>
                <Botao
                  testID="button-client-existing"
                  titulo="Cliente cadastrado"
                  variante={modoCliente === "existente" ? "primario" : "contorno"}
                  onPress={() => setModoCliente("existente")}
                />
                <Botao
                  testID="button-client-new"
                  titulo="Cadastrar agora"
                  variante={modoCliente === "novo" ? "primario" : "contorno"}
                  onPress={() => setModoCliente("novo")}
                />
              </View>

              {modoCliente === "existente" ? (
                clientes.length === 0 ? (
                  <Text style={{ color: cores.suaveTexto }}>
                    Nenhum cliente cadastrado. Use “Cadastrar agora” para criar o primeiro.
                  </Text>
                ) : (
                  <View style={{ gap: espaco.sm }}>
                    <Rotulo>Cliente *</Rotulo>
                    <Seletor
                      testID="select-client"
                      valor={clienteId}
                      onChange={preencherCliente}
                      opcoes={opcoesClientes}
                      placeholder="Selecione o cliente"
                    />
                  </View>
                )
              ) : (
                <View style={{ flexDirection: ehDesktop ? "row" : "column", gap: espaco.md }}>
                  <View style={{ flex: 1, gap: espaco.sm }}>
                    <Rotulo>Nome *</Rotulo>
                    <Campo
                      testID="input-customer"
                      valor={nomeCliente}
                      onChange={setNomeCliente}
                      placeholder="Nome do cliente"
                    />
                  </View>
                  <View style={{ flex: 1, gap: espaco.sm }}>
                    <Rotulo>Telefone *</Rotulo>
                    <Campo
                      testID="input-customer-contact"
                      valor={telefoneCliente}
                      onChange={setTelefoneCliente}
                      placeholder="(11) 98765-4321"
                      teclado="phone-pad"
                    />
                  </View>
                </View>
              )}
            </>
          )}
        </View>
      </Cartao>

      <Cartao>
        <View style={{ padding: espaco.xl, gap: espaco.lg }}>
          <Text style={{ color: cores.texto, fontSize: fonte.lg, fontWeight: "600" }}>Aparelho</Text>

          <View style={{ flexDirection: ehDesktop ? "row" : "column", gap: espaco.md }}>
            <View style={{ flex: 1, gap: espaco.sm }}>
              <Rotulo>Tipo *</Rotulo>
              <Seletor
                testID="select-device-type"
                valor={tipoAparelho}
                onChange={setTipoAparelho}
                opcoes={tiposAparelho.map((item) => ({ valor: item, rotulo: item }))}
              />
            </View>
            <View style={{ flex: 1, gap: espaco.sm }}>
              <Rotulo>Marca *</Rotulo>
              <Seletor
                testID="select-device-brand"
                valor={marca}
                onChange={setMarca}
                opcoes={marcasAparelho.map((item) => ({ valor: item, rotulo: item }))}
              />
            </View>
          </View>

          {marca === "Outra" ? (
            <View style={{ gap: espaco.sm }}>
              <Rotulo>Marca (outra) *</Rotulo>
              <Campo
                testID="input-device-brand-other"
                valor={marcaOutra}
                onChange={setMarcaOutra}
                placeholder="Informe a marca"
              />
            </View>
          ) : null}

          <View style={{ flexDirection: ehDesktop ? "row" : "column", gap: espaco.md }}>
            <View style={{ flex: 1, gap: espaco.sm }}>
              <Rotulo>Modelo *</Rotulo>
              <Campo
                testID="input-device-model"
                valor={modelo}
                onChange={setModelo}
                placeholder="Ex: Galaxy S21"
              />
            </View>
            <View style={{ flex: 1, gap: espaco.sm }}>
              <Rotulo>Estado físico *</Rotulo>
              <Seletor
                testID="select-device-condition"
                valor={estadoAparelho}
                onChange={setEstadoAparelho}
                opcoes={estadosAparelho.map((item) => ({ valor: item, rotulo: item }))}
              />
            </View>
          </View>

          <View style={{ gap: espaco.sm }}>
            <Rotulo>Defeito / Observações *</Rotulo>
            <AreaTexto
              testID="input-issue"
              valor={problema}
              onChange={setProblema}
              placeholder="Descreva o problema relatado..."
            />
          </View>
        </View>
      </Cartao>

      <Cartao>
        <View style={{ padding: espaco.xl, gap: espaco.lg }}>
          <Text style={{ color: cores.texto, fontSize: fonte.lg, fontWeight: "600" }}>
            Serviços (Mão de Obra)
          </Text>

          {opcoesServicos.length === 0 ? (
            <Text style={{ color: cores.suaveTexto, fontSize: fonte.sm }}>
              Nenhum serviço cadastrado. Cadastre serviços em Serviços antes de adicionar à OS.
            </Text>
          ) : (
            <View style={{ flexDirection: ehDesktop ? "row" : "column", gap: espaco.md, alignItems: "flex-end" }}>
              <View style={{ flex: 1, gap: espaco.sm }}>
                <Rotulo>Adicionar serviço</Rotulo>
                <Seletor
                  testID="select-service"
                  valor={servicoSelecionado}
                  onChange={setServicoSelecionado}
                  opcoes={opcoesServicos}
                  placeholder="Selecione um serviço"
                />
              </View>
              <Botao
                testID="button-add-service-item"
                titulo="Adicionar"
                icone={<Plus size={16} color={cores.primariaTexto} />}
                onPress={adicionarServico}
              />
            </View>
          )}

          {itensServico.length > 0 ? (
            <View style={{ gap: espaco.md }}>
              {itensServico.map((item) => (
                <View
                  key={item.servicoId}
                  style={{
                    borderWidth: 1,
                    borderColor: cores.borda,
                    borderRadius: raio.medio,
                    padding: espaco.md,
                    gap: espaco.sm,
                  }}
                >
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Text style={{ color: cores.texto, fontSize: fonte.base, fontWeight: "600" }}>{item.nome}</Text>
                    <Botao
                      testID={`button-remove-service-${item.servicoId}`}
                      variante="fantasma"
                      tamanho="icone"
                      onPress={() => removerItem(item.servicoId)}
                      icone={<Trash2 size={16} color={cores.texto} />}
                    />
                  </View>
                  {item.descricao ? (
                    <Text style={{ color: cores.suaveTexto, fontSize: fonte.sm }}>{item.descricao}</Text>
                  ) : null}
                  <View style={{ gap: espaco.sm }}>
                    <Rotulo>Valor cobrado (R$)</Rotulo>
                    <Campo
                      testID={`input-service-value-${item.servicoId}`}
                      valor={item.valorCobrado}
                      onChange={(texto) => atualizarValorItem(item.servicoId, texto)}
                      placeholder="0,00"
                      teclado="decimal-pad"
                    />
                  </View>
                </View>
              ))}

              <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
                <Text style={{ color: cores.primaria, fontSize: fonte.lg, fontWeight: "700" }}>
                  Subtotal Serviços: {moeda(totalItensServico)}
                </Text>
              </View>
            </View>
          ) : null}
        </View>
      </Cartao>

      <Cartao>
        <View style={{ padding: espaco.xl, gap: espaco.lg }}>
          <View style={{ gap: espaco.xs }}>
            <Text style={{ color: cores.texto, fontSize: fonte.lg, fontWeight: "600" }}>
              Peças do Estoque
            </Text>
            <Text style={{ color: cores.suaveTexto, fontSize: fonte.xs }}>
              O estoque é baixado automaticamente quando a OS entra em Em Andamento, Pronto para retirada ou Entregue (e devolvido se Cancelada).
            </Text>
          </View>

          {opcoesProdutos.length === 0 ? (
            <Text style={{ color: cores.suaveTexto, fontSize: fonte.sm }}>
              Nenhum produto cadastrado no estoque.
            </Text>
          ) : (
            <View style={{ flexDirection: ehDesktop ? "row" : "column", gap: espaco.md, alignItems: "flex-end" }}>
              <View style={{ flex: 1, gap: espaco.sm }}>
                <Rotulo>Adicionar peça</Rotulo>
                <Seletor
                  testID="select-part-product"
                  valor={produtoSelecionado}
                  onChange={setProdutoSelecionado}
                  opcoes={opcoesProdutos}
                  placeholder="Selecione um produto do estoque"
                />
              </View>
              <Botao
                testID="button-add-part-item"
                titulo="Adicionar Peça"
                icone={<Plus size={16} color={cores.primariaTexto} />}
                onPress={adicionarPeca}
              />
            </View>
          )}

          {itensPeca.length > 0 ? (
            <View style={{ gap: espaco.md }}>
              {itensPeca.map((item) => {
                const qtd = Math.max(1, Math.floor(paraNumero(item.quantidade || "1")));
                const subtotal = qtd * paraNumero(item.precoUnitario || "0");
                const semEstoque = !item.estoqueBaixado && qtd > item.estoqueDisponivel;

                return (
                  <View
                    key={item.produtoId}
                    style={{
                      borderWidth: 1,
                      borderColor: semEstoque ? cores.perigo : cores.borda,
                      borderRadius: raio.medio,
                      padding: espaco.md,
                      gap: espaco.sm,
                    }}
                  >
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm, flex: 1 }}>
                        <Text style={{ color: cores.texto, fontSize: fonte.base, fontWeight: "600" }}>
                          {item.nome}
                        </Text>
                        <Selo
                          texto={item.estoqueBaixado ? "Baixado" : `Disp: ${item.estoqueDisponivel}`}
                          variante={semEstoque ? "perigo" : item.estoqueBaixado ? "primario" : "contorno"}
                        />
                      </View>
                      <Botao
                        testID={`button-remove-part-${item.produtoId}`}
                        variante="fantasma"
                        tamanho="icone"
                        onPress={() => removerPeca(item.produtoId)}
                        icone={<Trash2 size={16} color={cores.texto} />}
                      />
                    </View>

                    <View style={{ flexDirection: ehDesktop ? "row" : "column", gap: espaco.md }}>
                      <View style={{ flex: 1, gap: espaco.sm }}>
                        <Rotulo>Quantidade</Rotulo>
                        <Campo
                          testID={`input-part-qty-${item.produtoId}`}
                          valor={item.quantidade}
                          onChange={(texto) => atualizarPeca(item.produtoId, "quantidade", texto)}
                          placeholder="1"
                          teclado="number-pad"
                        />
                      </View>
                      <View style={{ flex: 1, gap: espaco.sm }}>
                        <Rotulo>Preço unitário (R$)</Rotulo>
                        <Campo
                          testID={`input-part-price-${item.produtoId}`}
                          valor={item.precoUnitario}
                          onChange={(texto) => atualizarPeca(item.produtoId, "precoUnitario", texto)}
                          placeholder="0,00"
                          teclado="decimal-pad"
                        />
                      </View>
                    </View>

                    <Text style={{ color: cores.suaveTexto, fontSize: fonte.xs, textAlign: "right" }}>
                      Subtotal peça: {moeda(subtotal)}
                    </Text>
                  </View>
                );
              })}

              <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
                <Text style={{ color: cores.primaria, fontSize: fonte.lg, fontWeight: "700" }}>
                  Subtotal Peças: {moeda(totalItensPeca)}
                </Text>
              </View>
            </View>
          ) : null}
        </View>
      </Cartao>

      <Cartao>
        <View style={{ padding: espaco.xl, gap: espaco.lg }}>
          <Text style={{ color: cores.texto, fontSize: fonte.lg, fontWeight: "600" }}>
            Atendimento & Financeiro
          </Text>

          <View style={{ flexDirection: ehDesktop ? "row" : "column", gap: espaco.md }}>
            <View style={{ flex: 1, gap: espaco.sm }}>
              <Rotulo>Status do conserto</Rotulo>
              <Seletor
                testID="select-status"
                valor={status}
                onChange={setStatus}
                opcoes={statusOrdemServico.map((item) => ({ valor: item, rotulo: item }))}
              />
            </View>
            <View style={{ flex: 1, gap: espaco.sm }}>
              <Rotulo>Prioridade</Rotulo>
              <Seletor
                testID="select-priority"
                valor={prioridade}
                onChange={setPrioridade}
                opcoes={prioridadesOrdemServico.map((item) => ({ valor: item, rotulo: item }))}
              />
            </View>
          </View>

          <View style={{ flexDirection: ehDesktop ? "row" : "column", gap: espaco.md }}>
            <View style={{ flex: 1, gap: espaco.sm }}>
              <Rotulo>Técnico responsável</Rotulo>
              <Seletor
                testID="select-technician"
                valor={tecnicoUsuarioId}
                onChange={setTecnicoUsuarioId}
                opcoes={opcoesTecnicos}
              />
            </View>
            <View style={{ flex: 1, gap: espaco.sm }}>
              <Rotulo>Forma de pagamento</Rotulo>
              <Seletor
                testID="select-os-payment-method"
                valor={formaPagamento}
                onChange={setFormaPagamento}
                opcoes={opcoesPagamento}
              />
            </View>
          </View>

          <View style={{ flexDirection: ehDesktop ? "row" : "column", gap: espaco.md }}>
            <View style={{ flex: 1, gap: espaco.sm }}>
              <Rotulo>Prazo</Rotulo>
              <Campo testID="input-deadline" valor={prazo} onChange={setPrazo} placeholder="AAAA-MM-DD" />
            </View>
            <View style={{ flex: 1, gap: espaco.sm }}>
              <Rotulo>{temItens ? "Valor total (serviços + peças)" : "Valor estimado"}</Rotulo>
              <Campo
                testID="input-value"
                valor={temItens ? moeda(valorCalculado) : valor}
                onChange={setValor}
                placeholder="0,00"
                teclado="decimal-pad"
                editavel={!temItens}
              />
              {temItens ? (
                <Text style={{ color: cores.suaveTexto, fontSize: fonte.xs }}>
                  Calculado automaticamente a partir dos serviços e peças adicionados.
                </Text>
              ) : null}
            </View>
          </View>

          <View style={{ flexDirection: ehDesktop ? "row" : "column", gap: espaco.md }}>
            <Botao
              testID="button-save-service-order"
              titulo={editando ? "Salvar alterações" : "Salvar Ordem"}
              carregando={salvando}
              onPress={salvar}
            />
            {editando ? (
              <Botao
                testID="button-delete-service-order"
                titulo="Excluir OS"
                variante="perigo"
                onPress={() => setConfirmarExclusao(true)}
              />
            ) : null}
          </View>
        </View>
      </Cartao>

      <Dialogo
        aberto={confirmarExclusao}
        onFechar={() => setConfirmarExclusao(false)}
        titulo="Excluir ordem de serviço?"
        descricao="Essa ação não pode ser desfeita. Caso haja peças baixadas, elas retornarão ao estoque."
        testID="dialog-delete-service-order"
        rodape={
          <>
            <Botao variante="contorno" titulo="Cancelar" onPress={() => setConfirmarExclusao(false)} />
            <Botao
              testID="button-confirm-delete-service-order"
              variante="perigo"
              titulo="Excluir"
              carregando={excluir.isPending}
              onPress={confirmarRemocao}
            />
          </>
        }
      />
    </View>
  );
}
