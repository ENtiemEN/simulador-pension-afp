"use client";
import { Check, Minus } from "lucide-react";
import { percentilMuerte, supervivencia } from "@/modelo/mortalidad";
import { GraficoFondo, GraficoPension, Leyenda, LineaDeVida } from "@/components/Graficos";
import { useSim } from "@/components/SimProvider";
import { VistaJuego } from "@/components/VistaJuego";
import { Animado, Cita, Linea, Tarjeta, miles, pct, soles } from "@/components/ui";

export default function Simulacion() {
  const { s, r } = useSim();
  const es95 = s.modalidad === "retiro-95";
  return (
    <VistaJuego>
      <div className="flex h-full min-h-[680px] flex-col gap-4">
        <Tarjeta className="flex min-h-0 flex-1 flex-col">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[13px] text-ink-2">Fondo a los {s.edadJubilacion}</div>
              <div className="num font-serif text-[36px] leading-none text-ink">
                <Animado valor={r.fondoJubilacion} formato={miles} />
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Leyenda items={[{ nombre: "Aportes", color: "var(--neutral-1)" }, { nombre: "Rentabilidad", color: "var(--accent)" }]} />
              <span className="font-mono text-[11px] text-ink-3">
                {pct(1 - r.totalAportado / Math.max(r.fondoJubilacion, 1), 0)} es rentabilidad · {r.mesesAporte} aportes
              </span>
            </div>
          </div>
          <div className="min-h-0 flex-1">
            <GraficoFondo r={r} alto="100%" />
          </div>
          <div className="mt-4">
            <LineaDeVida r={r} s={s} />
          </div>
        </Tarjeta>

        <div className="grid h-[248px] shrink-0 gap-4 xl:grid-cols-[1fr_300px]">
          <Tarjeta className="flex min-h-0 flex-col" titulo={es95 ? "Retiro del 95.5 % en cuotas" : "Pensión por edad"} nota={`${s.edadMuerte - s.edadJubilacion} años de cobro`}>
            <div className="min-h-0 flex-1">
              <GraficoPension r={r} minima={s.pensionMinima} modalidad={s.modalidad} alto="100%" />
            </div>
          </Tarjeta>
          <Tarjeta titulo="Vida y pensión mínima">
            <Linea etiqueta={`Llegar a ${s.edadMuerte}`} valor={pct(supervivencia(s.edadJubilacion, s.edadMuerte - s.edadJubilacion), 0)} cita="mortalidad" />
            <Linea etiqueta="Edad mediana" valor={`${Math.round(percentilMuerte(s.edadJubilacion, 0.5))} años`} />
            <div className="mt-3 flex items-start gap-2 text-[12px] leading-[18px] text-ink-2">
              {r.accedePensionMinima && !es95 ? <Check size={16} strokeWidth={1.5} className="shrink-0 text-accent" /> : <Minus size={16} strokeWidth={1.5} className="shrink-0 text-ink-3" />}
              <span>
                {r.accedePensionMinima ? (es95 ? "Pierde la mínima" : `Mínima de ${soles(s.pensionMinima)} garantizada`) : "Sin pensión mínima"}
                <Cita id="pensionMinima" />
              </span>
            </div>
          </Tarjeta>
        </div>
      </div>
    </VistaJuego>
  );
}
