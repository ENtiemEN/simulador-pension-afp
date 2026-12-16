"use client";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { MODALIDAD } from "@/reporte/datos";
import { Supuestos } from "@/modelo/parametros";
import { aplicar, Candidato, NOMBRE_OBJETIVO, Objetivo, optimizar } from "@/modelo/optimizador";
import { boton, miles, Panel, pct, soles } from "@/components/ui";

const CORTO: Record<Objetivo, string> = { pension: "Pensión", pensionSegura: "En mal escenario", eficiencia: "Cobrado / aportado", totalCobrado: "Total cobrado", van: "VAN", tir: "TIR" };
const txtFondo = (f: Candidato["fondo"]) => (f === "ciclo" ? "Por edad" : `Fondo ${f}`);

const EXPLICA: Record<Objetivo, string> = {
  pension: "Sin mirar el riesgo: gana quien más aporta, con el fondo más agresivo y jubilándose tarde",
  pensionSegura: "La mejor pensión en un mal escenario (percentil 10 de Monte Carlo), entre las 30 de mayor pensión esperada",
  eficiencia: "Soles recibidos (pensión y herencia) por cada sol aportado",
  totalCobrado: "Dinero total recibido hasta la edad de fallecimiento, sin descontar",
  van: "Aportes y cobros descontados a la tasa elegida, en soles de hoy",
  tir: "Rentabilidad anual implícita de los aportes",
};

export function QueConviene({ s, onCargar }: { s: Supuestos; onCargar: (s: Supuestos) => void }) {
  const [objetivo, setObjetivo] = useState<Objetivo>("pensionSegura");
  const [lista, setLista] = useState<Candidato[] | null>(null);
  const [calculando, setCalculando] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCalculando(true);
    const t = setTimeout(() => {
      setLista(optimizar(s, objetivo).slice(0, 12));
      setCalculando(false);
    }, 50);
    return () => clearTimeout(t);
  }, [s, objetivo]);

  const valor = (c: Candidato) =>
    objetivo === "pensionSegura" ? soles(c.pensionP10 ?? 0) : objetivo === "eficiencia" ? `${c.eficiencia.toFixed(2)}×` : objetivo === "van" ? miles(c.van) : objetivo === "tir" ? (c.tir === null ? "—" : pct(c.tir, 2)) : objetivo === "totalCobrado" ? miles(c.totalCobrado) : soles(c.pension);

  return (
    <div className="grid gap-3 md:h-full md:grid-cols-[minmax(0,1fr)_236px] md:grid-rows-[minmax(0,1fr)]">
      <Panel titulo="Ordenar por" className="md:order-last scroll-fino min-h-0 overflow-y-auto">
        <div role="radiogroup" aria-label="Ordenar por" className="-mx-2 space-y-1">
          {(Object.keys(NOMBRE_OBJETIVO) as Objetivo[]).map((k) => {
            const activo = objetivo === k;
            return (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={activo}
                onClick={() => setObjetivo(k)}
                className={`flex min-h-9 w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-[13px] leading-[18px] transition-colors duration-150 ${activo ? "bg-raised font-medium text-ink" : "text-ink-2 hover:bg-raised/60 hover:text-ink"}`}
              >
                <span className={`h-3 w-3 shrink-0 rounded-full border ${activo ? "border-accent bg-accent shadow-[inset_0_0_0_2px_var(--raised)]" : "border-line-2"}`} />
                {NOMBRE_OBJETIVO[k]}
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-[12px] leading-[18px] text-ink-3">{EXPLICA[objetivo]}</p>
        <p className="mt-2 text-[12px] leading-[18px] text-ink-3">Combina ahorro extra en la AFP, fondo, forma de cobro y edad de jubilación. El resto de datos no cambia</p>
      </Panel>
      <div tabIndex={0} aria-label="Combinaciones" className={`scroll-fino min-h-0 min-w-0 overflow-auto rounded-xl border border-line bg-surface transition-opacity duration-150 ${calculando ? "opacity-50" : ""}`}>
        <table className="w-full text-[13px]">
          <thead className="sticky top-0 bg-surface shadow-[0_1px_0_var(--line-2)]">
            <tr className="text-[12px] text-ink-3">
              {["Extra", "Fondo", "Forma de cobro", "Se jubila"].map((x) => (
                <th key={x} scope="col" className="px-2 py-2.5 text-left font-normal whitespace-nowrap">
                  {x}
                </th>
              ))}
              {objetivo !== "pension" && <th className="px-2 py-2.5 text-right font-normal whitespace-nowrap">{CORTO[objetivo]}</th>}
              <th className={`px-2 py-2.5 text-right font-normal whitespace-nowrap ${objetivo === "pension" ? "" : "hidden 2xl:table-cell"}`}>Pensión mensual</th>
              <td />
            </tr>
          </thead>
          <tbody>
            {lista?.map((c, i) => (
              <tr key={i} className="border-b border-line last:border-0 hover:bg-paper">
                <td className="num px-2 py-1.5">{c.ahorroExtra === 0 ? "–" : pct(c.ahorroExtra, 0)}</td>
                <td className="px-2 py-1.5 whitespace-nowrap">{txtFondo(c.fondo)}</td>
                <td className="px-2 py-1.5 whitespace-nowrap">{MODALIDAD[c.modalidad]}</td>
                <td className="num px-2 py-1.5 whitespace-nowrap">{c.edadJubilacion} años</td>
                {objetivo !== "pension" && <td className={`num px-2 py-1.5 text-right font-medium whitespace-nowrap ${i === 0 ? "text-accent" : ""}`}>{valor(c)}</td>}
                <td className={`num px-2 py-1.5 text-right whitespace-nowrap ${objetivo === "pension" ? `font-medium ${i === 0 ? "text-accent" : ""}` : "hidden text-ink-2 2xl:table-cell"}`}>{soles(c.pension)}</td>
                <td className="px-2 py-1 text-right">
                  <button type="button" onClick={() => onCargar(aplicar(s, c))} aria-label={`Aplicar la combinación ${i + 1}`} title="Aplicar a mi simulación" className={`${boton.icono} h-8!`}>
                    <ArrowRight size={16} strokeWidth={1.5} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
