"use client";
import { GraficoAbanico, Histograma, Leyenda } from "@/components/Graficos";
import { useSim } from "@/components/SimProvider";
import { VistaJuego } from "@/components/VistaJuego";
import { Cita, Linea, Tarjeta, pct, soles } from "@/components/ui";

export default function Riesgo() {
  const { s, mc } = useSim();
  return (
    <VistaJuego>
      {!mc ? (
        <div className="font-mono text-[12px] text-ink-3">Simulando</div>
      ) : (
        <div className="grid h-full min-h-[600px] gap-4 xl:grid-cols-[1fr_320px]">
          <Tarjeta className="flex min-h-0 flex-col">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-4">
              <div className="text-[13px] text-ink-2">
                Fondo en 1 500 simulaciones
                <Cita id="volatilidad" />
              </div>
              <Leyenda items={[{ nombre: "Típico", color: "var(--accent)", linea: true }, { nombre: "50 %", color: "rgba(31,92,69,0.28)" }, { nombre: "80 %", color: "rgba(31,92,69,0.12)" }]} />
            </div>
            <div className="min-h-[320px] flex-1">
              <GraficoAbanico mc={mc} anioNacimiento={s.anioNacimiento} alto="100%" />
            </div>
          </Tarjeta>

          <Tarjeta className="flex flex-col">
            <div className="text-[13px] text-ink-2">Pensión típica</div>
            <div className="num mb-4 font-serif text-[40px] leading-none text-ink">{soles(mc.pension.p50)}</div>
            <Linea etiqueta="Mal escenario (P10)" valor={soles(mc.pension.p10)} />
            <Linea etiqueta="Buen escenario (P90)" valor={soles(mc.pension.p90)} />
            <Linea etiqueta={`Sobre ${soles(s.pensionMinima)}`} valor={pct(mc.probSobreMinima, 0)} />
            <div className="mt-auto pt-6">
              <div className="mb-1 text-[12px] text-ink-3">Distribución de la pensión</div>
              <Histograma mc={mc} minima={s.pensionMinima} />
            </div>
          </Tarjeta>
        </div>
      )}
    </VistaJuego>
  );
}
