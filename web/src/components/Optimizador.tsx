"use client";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Supuestos } from "@/modelo/parametros";
import { aplicar, Candidato, NOMBRE_OBJETIVO, Objetivo, optimizar } from "@/modelo/optimizador";
import { miles, pct, soles } from "./ui";

const TXT_EMP = { nunca: "Siempre independiente", sueldo: "Empresario con sueldo", dividendos: "Empresario con dividendos", honorarios: "Empresario con honorarios" };
const TXT_MOD = { "retiro-programado": "Retiro programado", "renta-vitalicia": "Renta vitalicia", "retiro-95": "Retira el 95.5 %" };
const txtFondo = (f: Candidato["fondo"]) => (f === "ciclo" ? "Ciclo de vida" : `Fondo ${f}`);

const EXPLICA: Record<Objetivo, string> = {
  pension: "Sin mirar el riesgo: gana quien más aporta, con el fondo más agresivo y jubilándose tarde",
  pensionSegura: "La mejor pensión en un mal escenario (percentil 10 de Monte Carlo), entre las 30 de mayor pensión esperada",
  eficiencia: "Soles recibidos (pensión y herencia) por cada sol aportado",
  totalCobrado: "Dinero total recibido hasta la edad de fallecimiento, sin descontar",
  van: "Aportes y cobros descontados a la tasa elegida, en soles de hoy",
  tir: "Rentabilidad anual implícita de los aportes",
};

export function Optimizador({ s, onCargar }: { s: Supuestos; onCargar: (s: Supuestos) => void }) {
  const [objetivo, setObjetivo] = useState<Objetivo>("pensionSegura");
  const [lista, setLista] = useState<Candidato[] | null>(null);
  const [calculando, setCalculando] = useState(false);

  useEffect(() => {
    setCalculando(true);
    const t = setTimeout(() => {
      setLista(optimizar(s, objetivo).slice(0, 10));
      setCalculando(false);
    }, 50);
    return () => clearTimeout(t);
  }, [s, objetivo]);

  const valor = (c: Candidato) =>
    objetivo === "pensionSegura" ? soles(c.pensionP10 ?? 0) : objetivo === "eficiencia" ? `${c.eficiencia.toFixed(2)}×` : objetivo === "van" ? miles(c.van) : objetivo === "tir" ? (c.tir === null ? "—" : pct(c.tir, 2)) : objetivo === "totalCobrado" ? miles(c.totalCobrado) : soles(c.pension);

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <div>
        <div className="mb-2 text-[13px] font-medium text-ink">Criterio</div>
        <div role="radiogroup" aria-label="Criterio" className="space-y-0.5">
          {(Object.keys(NOMBRE_OBJETIVO) as Objetivo[]).map((k) => {
            const activo = objetivo === k;
            return (
              <button
                key={k}
                role="radio"
                aria-checked={activo}
                onClick={() => setObjetivo(k)}
                className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-left text-[13px] transition-colors duration-150 ${activo ? "bg-raised text-ink" : "text-ink-2 hover:bg-raised/60 hover:text-ink"}`}
              >
                <span className={`h-3 w-3 shrink-0 rounded-full border ${activo ? "border-accent bg-accent shadow-[inset_0_0_0_2px_var(--raised)]" : "border-line-2"}`} />
                {NOMBRE_OBJETIVO[k]}
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-[12px] leading-[18px] text-ink-3">{EXPLICA[objetivo]}</p>
      </div>

      <div className="min-w-0">
        <div className={`overflow-x-auto rounded-xl border border-line bg-surface transition-opacity duration-150 ${calculando ? "opacity-50" : ""}`}>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-[12px] text-ink-3">
                <th className="px-4 py-3 font-normal">#</th>
                <th className="px-4 py-3 font-normal">Vida laboral</th>
                <th className="px-4 py-3 font-normal">Voluntario</th>
                <th className="px-4 py-3 font-normal">Fondo</th>
                <th className="px-4 py-3 font-normal">Al jubilarse</th>
                <th className="px-4 py-3 font-normal">Edad</th>
                <th className="px-4 py-3 text-right font-normal">Criterio</th>
                <th className="px-4 py-3 text-right font-normal">Pensión</th>
                <th className="px-2 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {lista?.map((c, i) => (
                <tr key={i} className="group border-b border-line last:border-0 hover:bg-paper/60">
                  <td className="num px-4 py-2.5 font-mono text-[12px] text-ink-3">{i + 1}</td>
                  <td className="px-4 py-2.5 text-ink">{TXT_EMP[c.modoEmpresario]}</td>
                  <td className="num px-4 py-2.5 font-mono text-[12px] text-ink-2">{c.voluntario === 0 ? "—" : `+${pct(c.voluntario, 0)}`}</td>
                  <td className="px-4 py-2.5 text-ink-2">{txtFondo(c.fondo)}</td>
                  <td className="px-4 py-2.5 text-ink-2">{TXT_MOD[c.modalidad]}</td>
                  <td className="num px-4 py-2.5 font-mono text-[12px] text-ink-2">{c.edadJubilacion}</td>
                  <td className={`num px-4 py-2.5 text-right font-mono ${i === 0 ? "text-accent" : "text-ink"}`}>{valor(c)}</td>
                  <td className="num px-4 py-2.5 text-right font-mono text-[12px] text-ink-3">{soles(c.pension)}</td>
                  <td className="px-2 py-2.5 text-right">
                    <button
                      onClick={() => onCargar(aplicar(s, c))}
                      aria-label="Abrir en la simulación"
                      title="Abrir en la simulación"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-3 transition-colors duration-150 hover:bg-accent-soft hover:text-accent"
                    >
                      <ArrowRight size={16} strokeWidth={1.5} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[12px] text-ink-3">
          Vida laboral (3) × voluntario 0, 2, 5 o 10 % (4) × fondo (4) × uso del fondo (3) × jubilación a los 65, 67 o 70 (3). Como empresario se usan la edad y el sueldo de la simulación.
        </p>
      </div>
    </div>
  );
}
