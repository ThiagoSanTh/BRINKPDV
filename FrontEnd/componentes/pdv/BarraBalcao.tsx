import { User } from "lucide-react-native";
import { Text, View } from "react-native";

import { Cliente, Vendedor } from "../../lib/tipos";
import { useTema } from "../../tema/TemaProvider";
import { espaco, familia, fonte, raio } from "../../tema/tokens";
import { LogoBrink } from "../LogoBrink";
import { Selo } from "../ui/Selo";
import { Seletor } from "../ui/Seletor";

const CONSUMIDOR_FINAL = "__consumidor_final__";

export function BarraBalcao({
  vendedores,
  vendedorId,
  aoMudarVendedor,
  clientes,
  clienteId,
  aoMudarCliente,
  caixaAberto,
}: {
  vendedores: Vendedor[];
  vendedorId: string | null;
  aoMudarVendedor: (id: string) => void;
  clientes: Cliente[];
  clienteId: string;
  aoMudarCliente: (id: string) => void;
  caixaAberto?: boolean;
}) {
  const { cores, ehDesktop } = useTema();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: espaco.sm,
        paddingVertical: espaco.xs,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm, marginRight: espaco.xs }}>
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: raio.medio,
            backgroundColor: cores.tinta,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <LogoBrink tamanho={20} cor={cores.marca} />
        </View>
        <View>
          <Text
            style={{
              color: cores.texto,
              fontFamily: familia.principal,
              fontSize: fonte.md,
              fontWeight: "800",
              lineHeight: 18,
            }}
          >
            Balcão Brink
          </Text>
          {typeof caixaAberto === "boolean" ? (
            <View style={{ marginTop: 2 }}>
              <Selo
                texto={caixaAberto ? "Caixa aberto" : "Caixa fechado"}
                variante={caixaAberto ? "sucesso" : "alerta"}
              />
            </View>
          ) : null}
        </View>
      </View>

      <View style={{ flex: 1, minWidth: 160, maxWidth: ehDesktop ? 220 : undefined }}>
        <Seletor
          testID="select-customer"
          valor={clienteId || CONSUMIDOR_FINAL}
          onChange={aoMudarCliente}
          placeholder="Consumidor final"
          opcoes={[
            { valor: CONSUMIDOR_FINAL, rotulo: "Consumidor final" },
            ...clientes.map((c) => ({ valor: c.id, rotulo: c.nome })),
          ]}
        />
      </View>

      <View style={{ flex: 1, minWidth: 160, maxWidth: ehDesktop ? 200 : undefined }}>
        <Seletor
          testID="select-salesperson"
          valor={vendedorId}
          onChange={aoMudarVendedor}
          placeholder="Vendedor"
          opcoes={vendedores.map((v) => ({ valor: v.id, rotulo: v.nome }))}
        />
      </View>
    </View>
  );
}

export { CONSUMIDOR_FINAL };
