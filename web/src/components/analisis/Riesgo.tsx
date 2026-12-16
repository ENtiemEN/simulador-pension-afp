"use client";
import { useEffect, useState } from "react";
import { GraficoAbanico, Histograma, Leyenda } from "@/components/Graficos";
import { useSim } from "@/components/SimProvider";
import { Info, Linea, Panel, pct, soles } from "@/components/ui";
import { montecarlo, ResultadoMC } from "@/modelo/montecarlo";

export function Riesgo() {
  const { s } = useSim();
  const [mc, setMc] = useState<ResultadoMC | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setMc(montecarlo(s, 1500)), 60);
    return () => clearTimeout(t);
  }, [s]);
  if (!mc) return <p className="text-[13px] text-ink-3">Simulando</p>;
  return (
    <div className="grid gap-3 md:h-full md:grid-cols-[minmax(0,1fr)_236px] md:grid-rows-[minmax(0,1fr)]">
      <Panel
        className="flex h-[420px] min-h-0 flex-col md:h-auto"
        titulo={
          <>
            Fondo en 1,500 simulaciones
            <Info id="volatilidad">Cada año se sortea una rentabilidad alrededor de la tasa ingresada, según la volatilidad del fondo.</Info>
          </>
        }
      >
        <div className="mb-2">
          <Leyenda
            items={[
              { nombre: "Caso típico", color: "var(--accent)", linea: true },
              { nombre: "5 de cada 10 casos", color: "rgba(31,92,69,0.28)" },
              { nombre: "8 de cada 10 casos", color: "rgba(31,92,69,0.12)" },
            ]}
          />
        </div>
        <div className="min-h-0 flex-1">
          <GraficoAbanico mc={mc} s={s} />
        </div>
      </Panel>
      <Panel className="scroll-fino flex min-h-0 flex-col md:overflow-y-auto">
        <div className="text-[13px] text-ink-2">Pensión mensual típica</div>
        <div className="num mb-2 text-[28px] leading-9 font-medium text-accent">{soles(mc.pension.p50)}</div>
        <Linea etiqueta="Mal escenario (1 de cada 10)" valor={soles(mc.pension.p10)} />
        <Linea etiqueta="Buen escenario (1 de cada 10)" valor={soles(mc.pension.p90)} />
        <Linea etiqueta={`Cobrar ${soles(s.pensionMinima)} o más`} valor={pct(mc.probSobreMinima, 0)} />
        <div className="mt-4 text-[12px] text-ink-3">Casos según la pensión mensual</div>
        <div className="h-[180px] min-h-0 md:h-auto md:min-h-[110px] md:max-h-60 md:flex-1">
          <Histograma mc={mc} />
        </div>
      </Panel>
    </div>
  );
}
