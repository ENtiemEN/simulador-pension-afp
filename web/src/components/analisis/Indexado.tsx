"use client";
import { useEffect, useMemo, useState } from "react";
import { GraficoOpciones, Leyenda } from "@/components/Graficos";
import { useSim } from "@/components/SimProvider";
import { Campo, Info, miles, Opciones, Panel, pct, soles } from "@/components/ui";
import { comparar, rangos, tasasIndexado } from "@/modelo/inversion";
import { Indexado as Datos, INDICES, Indice, LIMITES } from "@/modelo/parametros";

type Vista = "mismo" | "extra";

export function Indexado() {
  const { s, set } = useSim();
  const [vista, setVista] = useState<Vista>("mismo");
  const c = useMemo(() => comparar(s), [s]);
  const [rango, setRango] = useState<ReturnType<typeof rangos> | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setRango(rangos(s)), 80);
    return () => clearTimeout(t);
  }, [s]);

  const x = s.indexado;
  const cambiar = (p: Partial<Datos>) => set({ indexado: { ...x, indice: "propio", ...p } });
  const mismo = vista === "mismo";
  const { afp, indexado } = mismo ? c.mismoDinero : c.ahorro;
  const nombres = mismo ? ["AFP", "Fondo indexado"] : ["Todo en la AFP", "AFP + indexado"];
  const dif = indexado.mensual - afp.mensual;
  const gana = dif > 0 ? (mismo ? "el fondo indexado" : "AFP + indexado") : mismo ? "la AFP" : "dejar todo en la AFP";
  const difMal = mismo && rango ? rango.indexado.p10 - rango.afp.p10 : 0;
  const filas: [string, string, string][] = [
    [`Dinero a los ${s.edadJubilacion}, ya pagado el impuesto`, soles(afp.fondo), soles(indexado.fondo)],
    ["Impuesto a la ganancia", "No paga", soles(indexado.impuesto)],
    [`Ingreso mensual hasta los ${s.edadMuerte}`, soles(afp.mensual), soles(indexado.mensual)],
    ...(mismo && rango
      ? ([
          ["Ingreso en un mal caso (1 de cada 10)", soles(rango.afp.p10), soles(rango.indexado.p10)],
          ["Ingreso en un buen caso (1 de cada 10)", soles(rango.afp.p90), soles(rango.indexado.p90)],
        ] as [string, string, string][])
      : []),
  ];

  return (
    <div className="grid gap-3 md:h-full md:grid-cols-[minmax(0,1fr)_236px] md:grid-rows-[minmax(0,1fr)]">
      <div className="scroll-fino flex min-h-0 min-w-0 flex-col gap-3 md:overflow-y-auto">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
          <Opciones<Vista>
            aria="Qué se compara"
            valor={vista}
            onChange={setVista}
            opciones={[
              { valor: "mismo", texto: "El mismo dinero" },
              { valor: "extra", texto: "Solo el ahorro extra" },
            ]}
          />
          <Leyenda
            items={[
              { nombre: nombres[0], color: "var(--series-1)", linea: true },
              { nombre: nombres[1], color: "var(--series-2)", linea: true },
            ]}
          />
        </div>
        <p className="shrink-0 text-[13px] leading-5 text-ink-2">
          {mismo
            ? "Qué pasaría si todo lo que aporta fuera a un fondo indexado. Es teórico: por ley, el aporte obligatorio no se puede desviar."
            : `El aporte obligatorio sigue en la AFP. Cambia dónde pone un ${pct(c.ahorro.pct, 0)} adicional de su ingreso${c.ahorro.esEjemplo ? " (ejemplo: todavía no tiene ahorro extra en Aportes)" : ""}.`}{" "}
          <strong className="font-medium text-ink">
            {Math.abs(dif) < 1 ? "Con estos supuestos dan lo mismo." : `Con estos supuestos, ${gana} daría ${soles(Math.abs(dif))} más al mes.`}
          </strong>
          {dif > 0 && difMal < -1 && ` Pero tiene más riesgo: en un mal caso daría ${soles(-difMal)} menos que la AFP.`}
        </p>
        <div className="h-[260px] shrink-0 md:h-auto md:min-h-[150px] md:flex-1 md:shrink">
          <GraficoOpciones s={s} afp={afp.saldos} indexado={indexado.saldos} nombres={nombres} />
        </div>
        <table className="w-full shrink-0 text-[13px]">
          <thead>
            <tr className="text-[12px] text-ink-3">
              <td />
              {nombres.map((n) => (
                <th key={n} scope="col" className="pb-1 pl-3 text-right font-normal">
                  {n}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map(([e, a, b], i) => (
              <tr key={e} className="border-t border-line">
                <th scope="row" className="py-1 text-left font-normal text-ink-2">
                  {e}
                  {i === 2 && <Info>El dinero se reparte en cuotas iguales, igual en las dos opciones. Por eso la cifra de la AFP difiere un poco de la pensión de arriba, que sigue las reglas de la forma de cobro.</Info>}
                </th>
                <td className={`num py-1 pl-3 text-right whitespace-nowrap ${i === 2 ? "font-medium" : ""}`}>{a}</td>
                <td className={`num py-1 pl-3 text-right whitespace-nowrap ${i === 2 ? "font-medium" : ""}`}>{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {c.capital.map((k) => (
          <p key={k.edad} className="shrink-0 rounded-lg bg-raised px-3 py-2 text-[12px] leading-4 text-ink-2">
            Los {soles(k.monto)} que pone a los {k.edad} para su negocio valdrían {miles(k.valor)} a los {s.edadJubilacion} en el fondo indexado. El negocio debería darle más que eso.
          </p>
        ))}
      </div>
      <Panel titulo="Fondo indexado" className="scroll-fino min-h-0 space-y-3 md:overflow-y-auto">
        <Opciones<Indice>
          aria="Índice"
          valor={x.indice}
          onChange={(v) => set({ indexado: v === "propio" ? { ...x, indice: v } : INDICES[v] })}
          opciones={[
            { valor: "global", texto: "Global", titulo: "Acciones de todo el mundo (MSCI ACWI)" },
            { valor: "sp500", texto: "S&P 500", titulo: "500 empresas grandes de EE. UU." },
            { valor: "propio", texto: "Propio", titulo: "Sus propios valores" },
          ]}
        />
        <Campo etiqueta="Rentabilidad en dólares" valor={x.rentUSD} limites={LIMITES.tasa} paso={0.005} unidad="%" onChange={(rentUSD) => cambiar({ rentUSD })} fuente={x.indice === "sp500" ? "indiceSp500" : "indiceGlobal"} nota={`${pct(tasasIndexado(s).real, 2)} real en soles`} />
        <Campo etiqueta="Subida anual del dólar" valor={x.depreciacion} limites={LIMITES.depreciacion} paso={0.005} unidad="%" onChange={(depreciacion) => cambiar({ depreciacion })} fuente="depreciacion" />
        <Campo etiqueta="Comisión anual" valor={x.comision} limites={LIMITES.comision} paso={0.0005} unidad="%" onChange={(comision) => cambiar({ comision })} fuente="comisionIndexado" />
        <Campo etiqueta="Impuesto a la ganancia" valor={x.impuesto} limites={LIMITES.impuesto} paso={0.01} unidad="%" onChange={(impuesto) => cambiar({ impuesto })} fuente="impuestoIndexado" />
        <Campo etiqueta="Volatilidad anual" valor={x.volatilidad} limites={LIMITES.volatilidad} paso={0.01} unidad="%" onChange={(volatilidad) => cambiar({ volatilidad })} ayuda="Cuánto varía el resultado de un año a otro. A mayor volatilidad, más separados el mal y el buen caso." />
      </Panel>
    </div>
  );
}
