"use client";
import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { DEFAULTS, Supuestos } from "@/modelo/parametros";
import { simular } from "@/modelo/motor";
import { PRESETS } from "./Controles";
import { GraficoComparar, SERIES } from "./Graficos";
import { Tarjeta, miles, pct, soles } from "./ui";

interface Guardada {
  nombre: string;
  s: Supuestos;
}

const INICIALES: Guardada[] = PRESETS.slice(0, 3).map((p) => ({ nombre: p.nombre, s: { ...DEFAULTS, ...p.s } }));

export function Comparador({ s, onCargar }: { s: Supuestos; onCargar: (s: Supuestos) => void }) {
  const [lista, setLista] = useState<Guardada[]>(INICIALES);
  const [nombre, setNombre] = useState("Mi escenario");
  const res = useMemo(() => lista.map((g) => ({ nombre: g.nombre, r: simular(g.s), s: g.s })), [lista]);

  const filas: [string, (x: (typeof res)[number]) => string][] = [
    ["Pensión mensual inicial", (x) => soles(x.r.pensionMensual)],
    ["Fondo a la jubilación", (x) => miles(x.r.fondoJubilacion)],
    ["Total aportado", (x) => miles(x.r.totalAportado)],
    ["Total cobrado", (x) => miles(x.r.totalCobrado)],
    ["Herencia", (x) => (x.r.herencia > 0 ? miles(x.r.herencia) : "—")],
    ["Reemplazo del último ingreso", (x) => pct(x.r.tasaReemplazo, 0)],
    ["VAN", (x) => miles(x.r.evaluacion.van)],
    ["TIR real", (x) => (x.r.evaluacion.tir === null ? "—" : pct(x.r.evaluacion.tir, 2))],
    ["Pensión mínima garantizada", (x) => (x.r.accedePensionMinima && x.s.modalidad !== "retiro-95" ? "sí" : "no")],
  ];

  return (
    <div className="space-y-6">
      <Tarjeta titulo="Saldo del fondo por edad" nota="S/ de 2027">
        <GraficoComparar estrategias={res} />
      </Tarjeta>

      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="w-56 p-4 align-bottom">
                <div className="flex gap-2">
                  <input
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    aria-label="Nombre del escenario"
                    className="h-8 min-w-0 flex-1 rounded-md border border-line bg-paper px-2 text-[12px] font-normal focus:border-accent focus:outline-none"
                  />
                  <button
                    disabled={lista.length >= 4}
                    onClick={() => setLista([...lista, { nombre, s }])}
                    title={lista.length >= 4 ? "Máximo 4 escenarios" : "Guardar el escenario actual"}
                    className="inline-flex h-8 items-center gap-1 rounded-md bg-accent px-2.5 text-[12px] font-normal text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-30"
                  >
                    <Plus size={14} strokeWidth={1.5} />
                    Guardar
                  </button>
                </div>
              </th>
              {res.map((x, k) => (
                <th key={k} className="min-w-40 p-4 align-bottom font-normal">
                  <div className="flex items-center gap-2 text-ink">
                    <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: SERIES[k] }} />
                    <span className="font-medium">{x.nombre}</span>
                  </div>
                  <div className="mt-1 flex gap-1">
                    <button onClick={() => onCargar(x.s)} className="h-7 rounded-md px-1.5 text-[12px] text-accent transition-colors duration-150 hover:bg-accent-soft">
                      Abrir
                    </button>
                    <button aria-label={`Quitar ${x.nombre}`} onClick={() => setLista(lista.filter((_, j) => j !== k))} className="flex h-7 w-7 items-center justify-center rounded-md text-ink-3 transition-colors duration-150 hover:bg-raised hover:text-ink">
                      <X size={14} strokeWidth={1.5} />
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map(([t, f]) => (
              <tr key={t} className="border-b border-line last:border-0 hover:bg-paper/60">
                <td className="px-4 py-2.5 text-ink-2">{t}</td>
                {res.map((x, k) => (
                  <td key={k} className="num px-4 py-2.5 font-mono text-[13px] text-ink">
                    {f(x)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
