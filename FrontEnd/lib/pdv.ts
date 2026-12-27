import { Produto } from "./tipos";

export type ItemCarrinhoPdv = {
  id: string;
  nome: string;
  preco: number;
  quantidade: number;
  desconto: number;
};

export type EstadoCarrinhoPdv = {
  itens: ItemCarrinhoPdv[];
};

export type AcaoCarrinhoPdv =
  | { tipo: "adicionar"; produto: Pick<Produto, "id" | "nome" | "preco"> }
  | { tipo: "incrementar"; id: string }
  | { tipo: "decrementar"; id: string }
  | { tipo: "remover"; id: string }
  | { tipo: "desconto"; id: string; valor: number }
  | { tipo: "preco"; id: string; valor: number }
  | { tipo: "limpar" };

export const estadoInicialCarrinho: EstadoCarrinhoPdv = {
  itens: [],
};

function limitarDesconto(preco: number, quantidade: number, desconto: number): number {
  const max = Math.max(0, preco * quantidade);
  if (!Number.isFinite(desconto)) return 0;
  return Math.min(max, Math.max(0, desconto));
}

export function reducerCarrinhoPdv(
  estado: EstadoCarrinhoPdv,
  acao: AcaoCarrinhoPdv,
): EstadoCarrinhoPdv {
  switch (acao.tipo) {
    case "adicionar": {
      const existente = estado.itens.find((item) => item.id === acao.produto.id);
      if (existente) {
        return {
          itens: estado.itens.map((item) =>
            item.id === acao.produto.id ? { ...item, quantidade: item.quantidade + 1 } : item,
          ),
        };
      }
      return {
        itens: [
          ...estado.itens,
          {
            id: acao.produto.id,
            nome: acao.produto.nome,
            preco: acao.produto.preco,
            quantidade: 1,
            desconto: 0,
          },
        ],
      };
    }

    case "incrementar":
      return {
        itens: estado.itens.map((item) =>
          item.id === acao.id ? { ...item, quantidade: item.quantidade + 1 } : item,
        ),
      };

    case "decrementar":
      return {
        itens: estado.itens.map((item) => {
          if (item.id !== acao.id || item.quantidade <= 1) return item;
          const novaQtd = item.quantidade - 1;
          return {
            ...item,
            quantidade: novaQtd,
            desconto: limitarDesconto(item.preco, novaQtd, item.desconto),
          };
        }),
      };

    case "remover":
      return {
        itens: estado.itens.filter((item) => item.id !== acao.id),
      };

    case "desconto":
      return {
        itens: estado.itens.map((item) =>
          item.id === acao.id
            ? { ...item, desconto: limitarDesconto(item.preco, item.quantidade, acao.valor) }
            : item,
        ),
      };

    case "preco": {
      const novoPreco = Number.isFinite(acao.valor) ? Math.max(0.01, acao.valor) : 0.01;
      return {
        itens: estado.itens.map((item) =>
          item.id === acao.id
            ? {
                ...item,
                preco: novoPreco,
                desconto: limitarDesconto(novoPreco, item.quantidade, item.desconto),
              }
            : item,
        ),
      };
    }

    case "limpar":
      return estadoInicialCarrinho;

    default:
      return estado;
  }
}

export function calcularTotaisCarrinho(itens: ItemCarrinhoPdv[]) {
  const quantidadeItens = itens.reduce((soma, item) => soma + item.quantidade, 0);
  const subtotal = itens.reduce((soma, item) => soma + item.preco * item.quantidade, 0);
  const descontoTotal = itens.reduce(
    (soma, item) => soma + limitarDesconto(item.preco, item.quantidade, item.desconto),
    0,
  );
  const total = Math.max(0, subtotal - descontoTotal);

  return { quantidadeItens, subtotal, descontoTotal, total };
}

export function filtrarProdutosPdv(
  produtos: Produto[],
  termo: string,
  categoria: string,
): Produto[] {
  const buscaNormalizada = termo.trim().toLowerCase();

  return produtos.filter((produto) => {
    const casaCategoria = categoria === "todas" ? true : produto.categoria === categoria;
    if (!casaCategoria) return false;
    if (!buscaNormalizada) return true;

    return [produto.nome, produto.sku, produto.codigoBarras, produto.categoria]
      .filter(Boolean)
      .map((valor) => String(valor).toLowerCase())
      .some((valor) => valor.includes(buscaNormalizada));
  });
}

export function buscarProdutoParaEnvio(
  produtos: Produto[],
  filtrados: Produto[],
  termo: string,
): Produto | undefined {
  const normalizado = termo.trim().toLowerCase();
  if (!normalizado) return undefined;

  const exato = produtos.find(
    (produto) =>
      (produto.codigoBarras && produto.codigoBarras.trim().toLowerCase() === normalizado) ||
      (produto.sku && produto.sku.trim().toLowerCase() === normalizado),
  );

  return exato ?? filtrados[0];
}

export function encontrarCategoriaPecas(categorias: string[]): string | null {
  const encontrada = categorias.find(
    (cat) => cat !== "todas" && /pe[cç]a/i.test(cat),
  );
  return encontrada ?? null;
}
