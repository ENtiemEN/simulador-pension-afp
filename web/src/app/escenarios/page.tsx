"use client";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { GraficoComparar, SERIES } from "@/components/Graficos";
import { PRESETS } from "@/components/presets";
import { ACTUAL, copiaGuardada, MAX_COMPARAR, useSim } from "@/components/SimProvider";
import { boton, miles, Panel } from "@/components/ui";
import { columna, texto } from "@/reporte/datos";

export default function Escenarios() {
  const { s, nombre, guardados, elegidos, comparar, guardar, borrar, cargar, alternar } = useSim();
  const router = useRouter();
  const series = useMemo(() => elegidos.map((e) => ({ ...columna(e.nombre, e.s), id: e.id, color: SERIES[e.casilla] })), [elegidos]);
  const lleno = !comparar.includes(null);
  const copia = copiaGuardada({ s, nombre, guardados });
  const grupos = [
    { titulo: "Sus casos", casos: [{ id: ACTUAL, nombre, desc: copia ? "Abierto en el simulador, guardado" : "Abierto en el simulador, sin guardar", s }, ...guardados.filter((g) => g.id !== copia?.id)] },
    { titulo: "Plantillas de ejemplo", casos: PRESETS },
  ];
  const abrir = (id: string) => {
    const x = elegidos.find((e) => e.id === id)!;
    if (id !== ACTUAL) cargar(x.s, x.nombre);
    router.push("/");
  };
  const mejor = (i: number) => Math.max(...series.map((x) => Number(x.valores[i].valor)));

  return (
    <div className="flex flex-col gap-3 p-4 md:grid md:h-full md:grid-cols-[260px_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)]">
      <h1 className="sr-only">Comparación de escenarios</h1>
      <Panel titulo="Comparar" nota={`${comparar.filter(Boolean).length} de ${MAX_COMPARAR}`} className="flex min-h-0 flex-col">
        <div className="scroll-fino -mx-2 min-h-0 flex-1 overflow-y-auto">
          {grupos.map((g) => (
            <div key={g.titulo} className="mb-4">
              <h3 className="px-2 pb-1 text-[12px] text-ink-3">{g.titulo}</h3>
              {g.casos.map((e) => {
                const k = comparar.indexOf(e.id);
                const activo = k >= 0;
                return (
                  <div key={e.id} className="flex items-center rounded-lg hover:bg-raised/60">
                    <label className={`flex min-w-0 flex-1 items-center gap-3 px-2 py-2 ${!activo && lleno ? "opacity-50" : "cursor-pointer"}`}>
                      <input type="checkbox" aria-label={`Comparar ${e.nombre}`} checked={activo} disabled={!activo && lleno} onChange={() => alternar(e.id)} className="h-4 w-4 shrink-0" style={{ accentColor: activo ? SERIES[k] : undefined }} />
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] text-ink">{e.nombre}</span>
                        <span className="block text-[12px] leading-4 text-ink-3">{e.desc}</span>
                      </span>
                    </label>
                    {guardados.some((x) => x.id === e.id) && (
                      <button type="button" aria-label={`Borrar ${e.nombre}`} title="Borrar" onClick={() => borrar(e.id)} className={boton.icono}>
                        <Trash2 size={16} strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <button type="button" disabled={!!copia} onClick={guardar} className={`${boton.secundario} mt-3 w-full shrink-0`}>
          <Plus size={16} strokeWidth={1.5} />
          Guardar mi simulación
        </button>
        <p className="mt-2 shrink-0 text-[12px] leading-4 text-ink-3">Guárdela, cambie algo en el simulador y compare las dos versiones aquí</p>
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
              {series.length === 0 && (
                <tr>
                  <td className="px-4 py-6 text-ink-3">Elija al menos un caso de la lista</td>
                </tr>
              )}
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
