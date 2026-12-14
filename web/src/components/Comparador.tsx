"use client";
import { useMemo, useState } from "react";
import { Supuestos } from "@/modelo/parametros";
import { simular } from "@/modelo/motor";
import { PRESETS } from "./Controles";
import { DEFAULTS } from "@/modelo/parametros";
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
    ["Herencia", (x) => miles(x.r.herencia)],
    ["Reemplazo del ingreso", (x) => pct(x.r.tasaReemplazo, 0)],
    ["VAN", (x) => miles(x.r.evaluacion.van)],
    ["TIR real", (x) => (x.r.evaluacion.tir === null ? "—" : pct(x.r.evaluacion.tir, 2))],
    ["Pensión mínima", (x) => (x.r.accedePensionMinima && x.s.modalidad !== "retiro-95" ? "Sí" : "No")],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          aria-label="Nombre del escenario"
          className="rounded-lg border border-line bg-surface px-3 py-1.5 text-[13px]"
        />
        <button
          disabled={lista.length >= 4}
          onClick={() => setLista([...lista, { nombre, s }])}
          className="rounded-lg bg-accent px-3 py-1.5 text-[12px] text-white disabled:opacity-40"
        >
          Guardar escenario actual
        </button>
        {lista.length >= 4 && <span className="text-[11px] text-ink-3">Máximo 4: quita uno para agregar otro.</span>}
      </div>
      <Tarjeta titulo="Saldo del fondo por edad (S/ de 2027)">
        <GraficoComparar estrategias={res} />
      </Tarjeta>
      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="p-3 font-medium text-ink-2"></th>
              {res.map((x, k) => (
                <th key={k} className="p-3 font-medium">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: SERIES[k] }} />
                    {x.nombre}
                  </div>
                  <div className="mt-1 flex gap-2 text-[11px] font-normal">
                    <button onClick={() => onCargar(x.s)} className="text-s1 hover:underline">
                      Cargar
                    </button>
                    <button onClick={() => setLista(lista.filter((_, j) => j !== k))} className="text-ink-3 hover:text-ink">
                      Quitar
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map(([t, f]) => (
              <tr key={t} className="border-b border-line last:border-0">
                <td className="p-3 text-ink-2">{t}</td>
                {res.map((x, k) => (
                  <td key={k} className="num p-3">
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
