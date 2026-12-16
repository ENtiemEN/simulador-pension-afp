"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { GraficoComparar, SERIES } from "@/components/Graficos";
import { PRESETS } from "@/components/presets";
import { useSim } from "@/components/SimProvider";
import { boton, miles, Panel } from "@/components/ui";
import { columna, texto } from "@/reporte/datos";

const MAX = SERIES.length;
const ACTUAL = "actual";

export default function Escenarios() {
  const { s, modificado, guardados, guardar, borrar, cargar, cargarPreset } = useSim();
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  // Cada casilla ocupada conserva su color aunque se quiten otros escenarios.
  const [casillas, setCasillas] = useState<(string | null)[]>([...PRESETS.map((p) => p.id), ACTUAL]);

  const todos = useMemo(() => [...PRESETS, ...(modificado ? [{ id: ACTUAL, nombre: "Personalizado", desc: "El del simulador", s }] : []), ...guardados], [s, modificado, guardados]);
  const series = useMemo(
    () =>
      casillas.flatMap((id, k) => {
        const e = todos.find((x) => x.id === id);
        return e ? [{ ...columna(e.nombre, e.s), id: e.id, color: SERIES[k] }] : [];
      }),
    [casillas, todos],
  );
  const libre = casillas.findIndex((id) => id === null || !todos.some((x) => x.id === id));
  const alternar = (id: string) => setCasillas((c) => (c.includes(id) ? c.map((x) => (x === id ? null : x)) : libre < 0 ? c : c.map((x, k) => (k === libre ? id : x))));
  const abrir = (id: string) => {
    if (PRESETS.some((p) => p.id === id)) cargarPreset(id);
    else if (id !== ACTUAL) cargar(todos.find((x) => x.id === id)!.s);
    router.push("/");
  };
  const mejor = (i: number) => Math.max(...series.map((x) => Number(x.valores[i].valor)));

  return (
    <div className="flex flex-col gap-3 p-4 md:grid md:h-full md:grid-cols-[260px_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)]">
      <h1 className="sr-only">Comparación de escenarios</h1>
      <Panel titulo="Escenarios" nota={`${series.length} de ${MAX}`} className="flex min-h-0 flex-col">
        <div className="scroll-fino -mx-2 min-h-0 flex-1 space-y-1 overflow-y-auto">
          {todos.map((e) => {
            const k = casillas.indexOf(e.id);
            const activo = k >= 0;
            return (
              <div key={e.id} className="flex items-center rounded-lg hover:bg-raised/60">
                <label className={`flex min-w-0 flex-1 items-center gap-3 px-2 py-2 ${!activo && libre < 0 ? "opacity-50" : "cursor-pointer"}`}>
                  <input type="checkbox" checked={activo} disabled={!activo && libre < 0} onChange={() => alternar(e.id)} className="h-4 w-4 shrink-0" style={{ accentColor: activo ? SERIES[k] : undefined }} />
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] text-ink">{e.nombre}</span>
                    <span className="block text-[12px] leading-4 text-ink-3">{e.desc}</span>
                  </span>
                </label>
                {guardados.some((g) => g.id === e.id) && (
                  <button type="button" aria-label={`Borrar ${e.nombre}`} title="Borrar" onClick={() => borrar(e.id)} className={boton.icono}>
                    <Trash2 size={16} strokeWidth={1.5} />
                  </button>
                )}
              </div>
            );
          })}
          {!modificado && <p className="px-2 pt-2 text-[12px] leading-4 text-ink-3">Al cambiar un dato en el simulador, su escenario aparece aquí para compararlo</p>}
        </div>
        <form
          className="mt-3 flex gap-2 border-t border-line pt-3"
          onSubmit={(ev) => {
            ev.preventDefault();
            const g = guardar(nombre.trim() || `Escenario ${guardados.length + 1}`);
            if (libre >= 0) setCasillas((c) => c.map((x, k) => (k === libre ? g.id : x)));
            setNombre("");
          }}
        >
          <input
            value={nombre}
            maxLength={30}
            onChange={(e) => setNombre(e.target.value)}
            aria-label="Nombre para guardar el escenario del simulador"
            placeholder="Nombre"
            className="h-9 min-w-0 flex-1 rounded-lg border border-line-2 bg-surface px-3 text-[13px] placeholder:text-ink-3 focus:border-accent focus-visible:outline-none"
          />
          <button type="submit" title="Guardar el escenario del simulador" className={boton.secundario}>
            <Plus size={16} strokeWidth={1.5} />
            Guardar
          </button>
        </form>
      </Panel>

      <div className="flex min-h-0 min-w-0 flex-col gap-3">
        <Panel titulo="Fondo acumulado por edad" nota="En soles de hoy" className="flex h-[300px] shrink-0 flex-col md:h-auto md:min-h-0 md:flex-1 md:shrink">
          <div className="min-h-0 flex-1">
            <GraficoComparar series={series} />
          </div>
        </Panel>
        <div tabIndex={0} aria-label="Tabla comparativa" className="scroll-fino overflow-auto rounded-xl border border-line bg-surface md:max-h-[52%] md:shrink-0">
          <table className="w-full text-[13px]">
            <thead className="sticky top-0 bg-surface shadow-[0_1px_0_var(--line-2)]">
              <tr>
                <th scope="col" className="px-4 py-2 text-left text-[12px] font-normal text-ink-3">
                  Indicador
                </th>
                {series.map((x) => (
                  <th key={x.id} scope="col" className="px-4 py-1 text-right font-medium">
                    <button type="button" onClick={() => abrir(x.id)} title="Abrir en el simulador" className="inline-flex h-7 items-center gap-2 rounded-md whitespace-nowrap hover:text-accent">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: x.color }} />
                      {x.nombre}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {series[0]?.valores.map((d, i) => (
                <tr key={d.etiqueta} className="border-b border-line last:border-0 hover:bg-paper">
                  <th scope="row" className="px-4 py-1.5 text-left font-normal text-ink-2">
                    {d.etiqueta}
                  </th>
                  {series.map((x) => (
                    <td key={x.id} className={`num px-4 py-1.5 text-right whitespace-nowrap ${i < 3 && series.length > 1 && x.valores[i].valor === mejor(i) ? "font-medium text-accent" : ""}`}>
                      {texto(x.valores[i])}
                      {i === 0 && x.r.pensionMensual > x.r.pensionPropia && <span className="block text-[11px] leading-4 text-ink-3">mínima legal; su fondo daría {miles(x.r.pensionPropia)}</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
