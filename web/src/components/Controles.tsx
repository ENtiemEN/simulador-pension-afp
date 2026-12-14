"use client";
import { ReactNode, useState } from "react";
import { DEFAULTS, EstrategiaFondo, Modalidad, ModoEmpresario, Supuestos } from "@/modelo/parametros";
import { Deslizador, Fuente, Segmentado, pct, soles } from "./ui";

export const PRESETS: { nombre: string; desc: string; s: Partial<Supuestos> }[] = [
  { nombre: "Siempre independiente", desc: "Aporte legal 2→5 %", s: {} },
  { nombre: "Empresario con sueldo", desc: "A los 35 se pone S/ 10k en planilla", s: { edadEmpresario: 35, modoEmpresario: "sueldo", sueldoEmpresario: 10000 } },
  { nombre: "Empresario con dividendos", desc: "A los 35 deja de aportar", s: { edadEmpresario: 35, modoEmpresario: "dividendos" } },
  { nombre: "Años sin clientes", desc: "5 años sin ingresos (2040–44)", s: { lagunas: [{ desde: 2040, hasta: 2044 }] } },
  { nombre: "Disciplinado", desc: "+5 % voluntario y ciclo de vida", s: { voluntario: 0.05, fondo: "ciclo" } },
];

function Grupo({ titulo, children, abierto = true }: { titulo: string; children: ReactNode; abierto?: boolean }) {
  return (
    <details open={abierto} className="group border-b border-line py-2 last:border-0">
      <summary className="flex cursor-pointer list-none items-center justify-between py-1 text-[12px] font-semibold text-ink">
        {titulo}
        <span className="text-ink-3 transition-transform group-open:rotate-90">›</span>
      </summary>
      <div className="pb-1">{children}</div>
    </details>
  );
}

export function Controles({ s, set }: { s: Supuestos; set: (p: Partial<Supuestos>) => void }) {
  const [presetActivo, setPreset] = useState<string | null>("Siempre independiente");
  const cambiar = (p: Partial<Supuestos>) => {
    setPreset(null);
    set(p);
  };
  const edadActual = Math.floor(2027 - s.anioNacimiento);

  return (
    <div className="text-ink">
      <div className="mb-3">
        <div className="mb-1.5 text-[12px] font-semibold">Escenarios rápidos</div>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.nombre}
              title={p.desc}
              onClick={() => {
                set({ ...DEFAULTS, ...p.s });
                setPreset(p.nombre);
              }}
              className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                presetActivo === p.nombre ? "border-accent bg-accent text-white" : "border-line text-ink-2 hover:border-ink-3"
              }`}
            >
              {p.nombre}
            </button>
          ))}
        </div>
      </div>

      <Grupo titulo="Ingresos (S/ de 2027 al mes)">
        <div className="mb-1 text-[11px] text-ink-3">
          Escalones de tu carrera <Fuente id="ingresos" />
        </div>
        <div className="space-y-1">
          {s.etapas.map((e, i) => (
            <div key={i} className="flex items-center gap-1.5 text-[12px]">
              <span className="w-10 text-ink-3">desde</span>
              <input
                type="number"
                aria-label="Año"
                value={e.desde}
                min={2027}
                max={2070}
                onChange={(ev) => cambiar({ etapas: s.etapas.map((x, j) => (j === i ? { ...x, desde: Number(ev.target.value) } : x)) })}
                className="num w-16 rounded border border-line bg-paper px-1.5 py-0.5"
              />
              <span className="text-ink-3">S/</span>
              <input
                type="number"
                aria-label="Ingreso mensual"
                value={e.monto}
                step={500}
                min={0}
                onChange={(ev) => cambiar({ etapas: s.etapas.map((x, j) => (j === i ? { ...x, monto: Number(ev.target.value) } : x)) })}
                className="num w-20 rounded border border-line bg-paper px-1.5 py-0.5"
              />
              <button aria-label="Quitar escalón" onClick={() => cambiar({ etapas: s.etapas.filter((_, j) => j !== i) })} className="px-1 text-ink-3 hover:text-ink">
                ×
              </button>
            </div>
          ))}
          <button
            onClick={() => {
              const u = s.etapas[s.etapas.length - 1];
              cambiar({ etapas: [...s.etapas, { desde: (u?.desde ?? 2027) + 5, monto: u?.monto ?? 3000 }] });
            }}
            className="text-[11px] text-s1 hover:underline"
          >
            + agregar escalón
          </button>
        </div>
      </Grupo>

      <Grupo titulo="Vida laboral">
        <Segmentado<string>
          etiqueta="¿Te vuelves empresario?"
          valor={s.edadEmpresario === null ? "no" : s.modoEmpresario}
          onChange={(v) => cambiar(v === "no" ? { edadEmpresario: null } : { edadEmpresario: s.edadEmpresario ?? 35, modoEmpresario: v as ModoEmpresario })}
          opciones={[
            { valor: "no", texto: "No" },
            { valor: "sueldo", texto: "Con sueldo" },
            { valor: "dividendos", texto: "Dividendos" },
            { valor: "honorarios", texto: "Honorarios" },
          ]}
          fuente={s.modoEmpresario === "dividendos" ? "dividendos" : s.modoEmpresario === "sueldo" ? "planilla" : "aporteIndependiente"}
        />
        {s.edadEmpresario !== null && (
          <>
            <Deslizador etiqueta="Edad en que emprendes" valor={s.edadEmpresario} min={edadActual + 1} max={60} paso={1} onChange={(v) => cambiar({ edadEmpresario: v })} formato={(v) => `${v} años`} />
            {s.modoEmpresario === "sueldo" && (
              <Deslizador etiqueta="Sueldo que te asignas" valor={s.sueldoEmpresario} min={1300} max={30000} paso={500} onChange={(v) => cambiar({ sueldoEmpresario: v })} formato={(v) => soles(v)} fuente="planilla" />
            )}
          </>
        )}
        <div className="py-1.5">
          <div className="flex items-center justify-between text-[13px] text-ink-2">
            <span>Años sin clientes</span>
            <button
              onClick={() => cambiar({ lagunas: [...s.lagunas, { desde: 2040, hasta: 2042 }] })}
              className="text-[11px] text-s1 hover:underline"
            >
              + agregar
            </button>
          </div>
          {s.lagunas.length === 0 && <div className="text-[11px] text-ink-3">Ninguno</div>}
          {s.lagunas.map((l, i) => (
            <div key={i} className="mt-1 flex items-center gap-1.5 text-[12px]">
              <input type="number" aria-label="Desde" value={l.desde} onChange={(e) => cambiar({ lagunas: s.lagunas.map((x, j) => (j === i ? { ...x, desde: Number(e.target.value) } : x)) })} className="num w-16 rounded border border-line bg-paper px-1.5 py-0.5" />
              <span className="text-ink-3">a</span>
              <input type="number" aria-label="Hasta" value={l.hasta} onChange={(e) => cambiar({ lagunas: s.lagunas.map((x, j) => (j === i ? { ...x, hasta: Number(e.target.value) } : x)) })} className="num w-16 rounded border border-line bg-paper px-1.5 py-0.5" />
              <button aria-label="Quitar" onClick={() => cambiar({ lagunas: s.lagunas.filter((_, j) => j !== i) })} className="px-1 text-ink-3 hover:text-ink">
                ×
              </button>
            </div>
          ))}
        </div>
      </Grupo>

      <Grupo titulo="Aportes">
        <div className="rounded-md bg-paper px-2.5 py-2 text-[11px] leading-snug text-ink-2">
          Obligatorio como independiente: 2 % (2028) → 5 % (desde 2034). <Fuente id="aporteIndependiente" />
        </div>
        <Deslizador etiqueta="Aporte voluntario extra" valor={s.voluntario} min={0} max={0.2} paso={0.01} onChange={(v) => cambiar({ voluntario: v })} formato={(v) => (v === 0 ? "Ninguno" : `+${pct(v, 0)} del ingreso`)} />
        <Deslizador etiqueta="Aporte voluntario en 2027" valor={s.aporte2027} min={0} max={0.2} paso={0.01} onChange={(v) => cambiar({ aporte2027: v })} formato={(v) => (v === 0 ? "No aporto" : pct(v, 0))} fuente="inicio2028" />
      </Grupo>

      <Grupo titulo="AFP y fondo">
        <Segmentado<EstrategiaFondo>
          etiqueta="Tipo de fondo"
          valor={s.fondo}
          onChange={(v) => cambiar({ fondo: v })}
          opciones={[
            { valor: 1, texto: "Fondo 1" },
            { valor: 2, texto: "Fondo 2" },
            { valor: 3, texto: "Fondo 3" },
            { valor: "ciclo", texto: "Ciclo de vida" },
          ]}
          fuente="rentabilidad"
        />
        {s.fondo === "ciclo" && <div className="text-[11px] text-ink-3">Fondo 3 hasta los 45, Fondo 2 hasta los 60, luego Fondo 1.</div>}
        <Deslizador etiqueta="Comisión anual sobre saldo" valor={s.comision} min={0.004} max={0.0125} paso={0.0001} onChange={(v) => cambiar({ comision: v })} formato={(v) => pct(v, 2)} fuente="comision" />
      </Grupo>

      <Grupo titulo="Jubilación">
        <Deslizador etiqueta="Edad de jubilación" valor={s.edadJubilacion} min={60} max={70} paso={1} onChange={(v) => cambiar({ edadJubilacion: v })} formato={(v) => `${v} años`} />
        <Segmentado<Modalidad>
          etiqueta="¿Qué haces con el fondo?"
          valor={s.modalidad}
          onChange={(v) => cambiar({ modalidad: v })}
          opciones={[
            { valor: "retiro-programado", texto: "Retiro programado" },
            { valor: "renta-vitalicia", texto: "Renta vitalicia" },
            { valor: "retiro-95", texto: "Retirar 95.5 %" },
          ]}
          fuente={s.modalidad === "retiro-95" ? "retiro95" : s.modalidad === "renta-vitalicia" ? "rentaVitalicia" : "pensionMinima"}
        />
        <Deslizador etiqueta="¿Hasta qué edad vives?" valor={s.edadMuerte} min={s.edadJubilacion + 1} max={105} paso={1} onChange={(v) => cambiar({ edadMuerte: v })} formato={(v) => `${v} años`} fuente="mortalidad" />
      </Grupo>

      <Grupo titulo="Supuestos de mercado" abierto={false}>
        {([1, 2, 3] as const).map((f) => (
          <Deslizador key={f} etiqueta={`Rentabilidad nominal Fondo ${f}`} valor={s.rentNominal[f]} min={0.02} max={0.12} paso={0.005} onChange={(v) => cambiar({ rentNominal: { ...s.rentNominal, [f]: v } })} formato={(v) => pct(v)} fuente="rentabilidad" />
        ))}
        <Deslizador etiqueta="Inflación anual" valor={s.inflacion} min={0} max={0.05} paso={0.005} onChange={(v) => cambiar({ inflacion: v })} formato={(v) => pct(v)} fuente="inflacion" />
        <Deslizador etiqueta="Rentabilidad real en jubilación" valor={s.rentRetiroProgramado} min={0} max={0.06} paso={0.005} onChange={(v) => cambiar({ rentRetiroProgramado: v })} formato={(v) => pct(v)} />
        <Deslizador etiqueta="Tasa de la renta vitalicia (real)" valor={s.tasaRentaVitalicia} min={0.01} max={0.05} paso={0.0025} onChange={(v) => cambiar({ tasaRentaVitalicia: v })} formato={(v) => pct(v, 2)} fuente="rentaVitalicia" />
        <Deslizador etiqueta="Tasa de descuento (VAN)" valor={s.tasaDescuento} min={0} max={0.08} paso={0.005} onChange={(v) => cambiar({ tasaDescuento: v })} formato={(v) => pct(v)} fuente="descuento" />
        <Deslizador etiqueta="Alternativa: invertir por mi cuenta" valor={s.rentBenchmark} min={0} max={0.08} paso={0.005} onChange={(v) => cambiar({ rentBenchmark: v })} formato={(v) => `${pct(v)} real`} fuente="benchmark" />
      </Grupo>

      <button onClick={() => { set(DEFAULTS); setPreset("Siempre independiente"); }} className="mt-3 text-[11px] text-ink-3 underline underline-offset-2 hover:text-ink">
        Restablecer todo
      </button>
    </div>
  );
}
