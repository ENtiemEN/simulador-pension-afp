"use client";
import { useState } from "react";
import { GraficoFlujos, Leyenda } from "@/components/Graficos";
import { useSim } from "@/components/SimProvider";
import { Campo, Info, Linea, miles, Opciones, Panel, pct, soles } from "@/components/ui";
import { LIMITES } from "@/modelo/parametros";

export default function VanTir() {
  const { s, r, set } = useSim();
  const [vista, setVista] = useState<"flujo" | "acumulado">("flujo");
  const e = r.evaluacion;
  return (
    <div className="grid gap-3 md:h-full md:grid-cols-[300px_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)]">
      <Panel className="scroll-fino min-h-0 overflow-y-auto">
        <div className="flex items-center text-[13px] text-ink-2">
          VAN al {pct(s.tasaDescuento)}
          <Info>Los aportes son egresos y las pensiones, ingresos. Positivo: rinde más que la tasa de descuento.</Info>
        </div>
        <div className={`num mb-2 text-[28px] leading-9 font-medium ${e.van >= 0 ? "text-accent" : "text-negative"}`}>{miles(e.van)}</div>
        <Linea etiqueta="TIR real" valor={e.tir === null ? "No se puede calcular" : pct(e.tir, 2)} />
        <Linea etiqueta="Recupera lo aportado" valor={e.edadRecuperacion ? `a los ${e.edadRecuperacion}` : "No lo recupera"} />
        <Linea etiqueta="Pensión con la AFP" valor={soles(r.pensionMensual)} />
        <Linea etiqueta="Invirtiendo por su cuenta" valor={soles(e.benchmarkPension)} />
        <div className="mt-4 space-y-4">
          <Campo etiqueta="Tasa de descuento real" valor={s.tasaDescuento} limites={LIMITES.tasaEvaluacion} paso={0.005} unidad="%" onChange={(v) => set({ tasaDescuento: v })} fuente="descuento" />
          <Campo etiqueta="Interés real por su cuenta" valor={s.rentBenchmark} limites={LIMITES.tasaEvaluacion} paso={0.005} unidad="%" onChange={(v) => set({ rentBenchmark: v })} fuente="benchmark" />
        </div>
      </Panel>
      <Panel className="flex h-[420px] min-h-0 flex-col md:h-auto">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          {vista === "flujo" ? (
            <Leyenda items={[{ nombre: "Aporta", color: "var(--neutral-1)" }, { nombre: "Cobra", color: "var(--accent)" }]} />
          ) : (
            <span className="text-[12px] text-ink-2">Suma de flujos sin descontar</span>
          )}
          <div className="w-56">
            <Opciones
              aria="Vista del flujo"
              valor={vista}
              onChange={setVista}
              opciones={[
                { valor: "flujo", texto: "Por año" },
                { valor: "acumulado", texto: "Acumulado" },
              ]}
            />
          </div>
        </div>
        <div className="min-h-0 flex-1">
          <GraficoFlujos r={r} s={s} vista={vista} />
        </div>
        {r.herencia > 0 && <p className="mt-2 text-[12px] text-ink-3">El último año incluye {miles(r.herencia)} de herencia</p>}
      </Panel>
    </div>
  );
}
