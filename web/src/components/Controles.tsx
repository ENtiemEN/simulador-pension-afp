"use client";
import { ReactNode } from "react";
import { ChevronDown, Plus, X } from "lucide-react";
import { DEFAULTS, EstrategiaFondo, Modalidad, ModoEmpresario, Supuestos } from "@/modelo/parametros";
import { Cita, Deslizador, Opciones, pct, soles } from "./ui";

export const PRESETS: { nombre: string; desc: string; s: Partial<Supuestos> }[] = [
  { nombre: "Siempre independiente", desc: "Aporte legal de 2 % a 5 %", s: {} },
  { nombre: "Empresario con sueldo", desc: "Desde los 35, S/ 10 000 en planilla", s: { edadEmpresario: 35, modoEmpresario: "sueldo", sueldoEmpresario: 10000 } },
  { nombre: "Empresario con dividendos", desc: "Desde los 35, sin aporte obligatorio", s: { edadEmpresario: 35, modoEmpresario: "dividendos" } },
  { nombre: "Años sin clientes", desc: "Sin ingresos de 2040 a 2044", s: { lagunas: [{ desde: 2040, hasta: 2044 }] } },
  { nombre: "Con aporte voluntario", desc: "5 % extra y fondo por ciclo de vida", s: { voluntario: 0.05, fondo: "ciclo" } },
];

const icono = { size: 16, strokeWidth: 1.5 } as const;
const entrada = "num h-8 rounded-md border border-line bg-paper px-2 font-mono text-[12px] text-ink transition-colors duration-150 hover:border-line-2 focus:border-accent focus:outline-none";

function Grupo({ titulo, children, abierto = true }: { titulo: string; children: ReactNode; abierto?: boolean }) {
  return (
    <details open={abierto} className="group border-t border-line">
      <summary className="flex h-11 cursor-pointer list-none items-center justify-between text-[13px] font-medium text-ink [&::-webkit-details-marker]:hidden">
        {titulo}
        <ChevronDown {...icono} className="text-ink-3 transition-transform duration-150 group-open:rotate-180" />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

function BotonTexto({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[12px] text-accent transition-colors duration-150 hover:bg-accent-soft">
      <Plus size={14} strokeWidth={1.5} />
      {children}
    </button>
  );
}

function Quitar({ onClick, etiqueta }: { onClick: () => void; etiqueta: string }) {
  return (
    <button aria-label={etiqueta} onClick={onClick} className="flex h-8 w-8 items-center justify-center rounded-md text-ink-3 transition-colors duration-150 hover:bg-raised hover:text-ink">
      <X {...icono} />
    </button>
  );
}

export function Controles({ s, set, preset, setPreset }: { s: Supuestos; set: (p: Partial<Supuestos>) => void; preset: string | null; setPreset: (n: string | null) => void }) {
  const cambiar = (p: Partial<Supuestos>) => {
    setPreset(null);
    set(p);
  };
  const edadActual = Math.floor(2027 - s.anioNacimiento);

  return (
    <div>
      <div className="pb-4">
        <div className="mb-2 text-[13px] font-medium text-ink">Escenario</div>
        <div role="radiogroup" aria-label="Escenario" className="space-y-0.5">
          {PRESETS.map((p) => {
            const activo = preset === p.nombre;
            return (
              <button
                key={p.nombre}
                role="radio"
                aria-checked={activo}
                onClick={() => {
                  set({ ...DEFAULTS, ...p.s });
                  setPreset(p.nombre);
                }}
                className={`flex w-full items-start gap-2.5 rounded-lg px-2 py-2 text-left transition-colors duration-150 ${activo ? "bg-raised" : "hover:bg-raised/60"}`}
              >
                <span className={`mt-1 h-3 w-3 shrink-0 rounded-full border ${activo ? "border-accent bg-accent shadow-[inset_0_0_0_2px_var(--raised)]" : "border-line-2"}`} />
                <span>
                  <span className="block text-[13px] text-ink">{p.nombre}</span>
                  <span className="block text-[12px] text-ink-3">{p.desc}</span>
                </span>
              </button>
            );
          })}
          {preset === null && <div className="px-2 pt-1 font-mono text-[11px] text-ink-3">Escenario personalizado</div>}
        </div>
      </div>

      <Grupo titulo="Ingresos mensuales (S/ de 2027)">
        <div className="mb-2 text-[12px] text-ink-3">
          Escalones de carrera
          <Cita id="ingresos" />
        </div>
        <div className="space-y-1">
          {s.etapas.map((e, i) => (
            <div key={i} className="grid grid-cols-[auto_64px_1fr_32px] items-center gap-2">
              <span className="w-12 text-[12px] text-ink-3">desde</span>
              <input type="number" aria-label="Año" value={e.desde} min={2027} max={2070} onChange={(ev) => cambiar({ etapas: s.etapas.map((x, j) => (j === i ? { ...x, desde: Number(ev.target.value) } : x)) })} className={entrada} />
              <input type="number" aria-label="Ingreso mensual" value={e.monto} step={500} min={0} onChange={(ev) => cambiar({ etapas: s.etapas.map((x, j) => (j === i ? { ...x, monto: Number(ev.target.value) } : x)) })} className={`${entrada} w-full`} />
              <Quitar etiqueta="Quitar escalón" onClick={() => cambiar({ etapas: s.etapas.filter((_, j) => j !== i) })} />
            </div>
          ))}
        </div>
        <div className="mt-1">
          <BotonTexto
            onClick={() => {
              const u = s.etapas[s.etapas.length - 1];
              cambiar({ etapas: [...s.etapas, { desde: (u?.desde ?? 2027) + 5, monto: u?.monto ?? 3000 }] });
            }}
          >
            Escalón
          </BotonTexto>
        </div>
      </Grupo>

      <Grupo titulo="Vida laboral">
        <Opciones<string>
          etiqueta="Pasar a empresario"
          valor={s.edadEmpresario === null ? "no" : s.modoEmpresario}
          onChange={(v) => cambiar(v === "no" ? { edadEmpresario: null } : { edadEmpresario: s.edadEmpresario ?? 35, modoEmpresario: v as ModoEmpresario })}
          columnas={2}
          opciones={[
            { valor: "no", texto: "No" },
            { valor: "sueldo", texto: "Con sueldo" },
            { valor: "dividendos", texto: "Con dividendos" },
            { valor: "honorarios", texto: "Con honorarios" },
          ]}
          fuente={s.edadEmpresario === null ? undefined : s.modoEmpresario === "dividendos" ? "dividendos" : s.modoEmpresario === "sueldo" ? "planilla" : "aporteIndependiente"}
        />
        {s.edadEmpresario !== null && (
          <>
            <Deslizador etiqueta="Edad al emprender" valor={s.edadEmpresario} min={edadActual + 1} max={60} paso={1} onChange={(v) => cambiar({ edadEmpresario: v })} formato={(v) => `${v} años`} />
            {s.modoEmpresario === "sueldo" && (
              <Deslizador etiqueta="Sueldo en planilla" valor={s.sueldoEmpresario} min={1300} max={30000} paso={500} onChange={(v) => cambiar({ sueldoEmpresario: v })} formato={soles} fuente="planilla" />
            )}
          </>
        )}
        <div className="pt-2">
          <div className="flex items-center justify-between">
            <span className="text-[13px] text-ink-2">Años sin clientes</span>
            <BotonTexto onClick={() => cambiar({ lagunas: [...s.lagunas, { desde: 2040, hasta: 2042 }] })}>Periodo</BotonTexto>
          </div>
          {s.lagunas.length === 0 && <div className="font-mono text-[11px] text-ink-3">Ninguno</div>}
          {s.lagunas.map((l, i) => (
            <div key={i} className="mt-1 grid grid-cols-[64px_auto_64px_32px] items-center gap-2">
              <input type="number" aria-label="Desde" value={l.desde} onChange={(e) => cambiar({ lagunas: s.lagunas.map((x, j) => (j === i ? { ...x, desde: Number(e.target.value) } : x)) })} className={entrada} />
              <span className="text-[12px] text-ink-3">a</span>
              <input type="number" aria-label="Hasta" value={l.hasta} onChange={(e) => cambiar({ lagunas: s.lagunas.map((x, j) => (j === i ? { ...x, hasta: Number(e.target.value) } : x)) })} className={entrada} />
              <Quitar etiqueta="Quitar periodo" onClick={() => cambiar({ lagunas: s.lagunas.filter((_, j) => j !== i) })} />
            </div>
          ))}
        </div>
      </Grupo>

      <Grupo titulo="Aportes">
        <div className="mb-1 rounded-lg bg-raised px-3 py-2 text-[12px] leading-[18px] text-ink-2">
          Obligatorio como independiente: 2 % en 2028, sube 1 punto cada dos años hasta 5 % en 2034
          <Cita id="aporteIndependiente" />
        </div>
        <Deslizador etiqueta="Aporte voluntario" valor={s.voluntario} min={0} max={0.2} paso={0.01} onChange={(v) => cambiar({ voluntario: v })} formato={(v) => (v === 0 ? "ninguno" : `+${pct(v, 0)} del ingreso`)} />
        <Deslizador etiqueta="Aporte voluntario en 2027" valor={s.aporte2027} min={0} max={0.2} paso={0.01} onChange={(v) => cambiar({ aporte2027: v })} formato={(v) => (v === 0 ? "ninguno" : pct(v, 0))} fuente="inicio2028" />
      </Grupo>

      <Grupo titulo="AFP y fondo">
        <Opciones<EstrategiaFondo>
          etiqueta="Tipo de fondo"
          valor={s.fondo}
          onChange={(v) => cambiar({ fondo: v })}
          columnas={4}
          opciones={[
            { valor: 1, texto: "1" },
            { valor: 2, texto: "2" },
            { valor: 3, texto: "3" },
            { valor: "ciclo", texto: "Ciclo" },
          ]}
          fuente="rentabilidad"
        />
        <div className="text-[12px] text-ink-3">
          {s.fondo === "ciclo" ? "Fondo 3 hasta los 45, fondo 2 hasta los 60 y luego fondo 1" : `Rentabilidad nominal esperada ${pct(s.rentNominal[s.fondo], 1)}`}
        </div>
        <Deslizador etiqueta="Comisión anual sobre saldo" valor={s.comision} min={0.004} max={0.0125} paso={0.0001} onChange={(v) => cambiar({ comision: v })} formato={(v) => pct(v, 2)} fuente="comision" />
      </Grupo>

      <Grupo titulo="Jubilación">
        <Deslizador etiqueta="Edad de jubilación" valor={s.edadJubilacion} min={60} max={70} paso={1} onChange={(v) => cambiar({ edadJubilacion: v })} formato={(v) => `${v} años`} />
        <Opciones<Modalidad>
          etiqueta="Uso del fondo"
          valor={s.modalidad}
          onChange={(v) => cambiar({ modalidad: v })}
          columnas={1}
          opciones={[
            { valor: "retiro-programado", texto: "Retiro programado" },
            { valor: "renta-vitalicia", texto: "Renta vitalicia" },
            { valor: "retiro-95", texto: "Retirar el 95.5 %" },
          ]}
          fuente={s.modalidad === "retiro-95" ? "retiro95" : s.modalidad === "renta-vitalicia" ? "rentaVitalicia" : "pensionMinima"}
        />
        <Deslizador etiqueta="Edad de fallecimiento" valor={s.edadMuerte} min={s.edadJubilacion + 1} max={105} paso={1} onChange={(v) => cambiar({ edadMuerte: v })} formato={(v) => `${v} años`} fuente="mortalidad" />
      </Grupo>

      <Grupo titulo="Supuestos de mercado" abierto={false}>
        {([1, 2, 3] as const).map((f) => (
          <Deslizador key={f} etiqueta={`Rentabilidad nominal fondo ${f}`} valor={s.rentNominal[f]} min={0.02} max={0.12} paso={0.005} onChange={(v) => cambiar({ rentNominal: { ...s.rentNominal, [f]: v } })} formato={(v) => pct(v)} fuente={f === 1 ? "rentabilidad" : undefined} />
        ))}
        <Deslizador etiqueta="Inflación anual" valor={s.inflacion} min={0} max={0.05} paso={0.005} onChange={(v) => cambiar({ inflacion: v })} formato={(v) => pct(v)} fuente="inflacion" />
        <Deslizador etiqueta="Rentabilidad real en la jubilación" valor={s.rentRetiroProgramado} min={0} max={0.06} paso={0.005} onChange={(v) => cambiar({ rentRetiroProgramado: v })} formato={(v) => pct(v)} />
        <Deslizador etiqueta="Tasa de la renta vitalicia" valor={s.tasaRentaVitalicia} min={0.01} max={0.05} paso={0.0025} onChange={(v) => cambiar({ tasaRentaVitalicia: v })} formato={(v) => pct(v, 2)} fuente="rentaVitalicia" />
        <Deslizador etiqueta="Tasa de descuento del VAN" valor={s.tasaDescuento} min={0} max={0.08} paso={0.005} onChange={(v) => cambiar({ tasaDescuento: v })} formato={(v) => pct(v)} fuente="descuento" />
        <Deslizador etiqueta="Invertir por mi cuenta" valor={s.rentBenchmark} min={0} max={0.08} paso={0.005} onChange={(v) => cambiar({ rentBenchmark: v })} formato={(v) => `${pct(v)} real`} fuente="benchmark" />
      </Grupo>

      <div className="border-t border-line pt-3">
        <button
          onClick={() => {
            set(DEFAULTS);
            setPreset(PRESETS[0].nombre);
          }}
          className="h-8 rounded-md px-2 text-[12px] text-ink-3 transition-colors duration-150 hover:bg-raised hover:text-ink"
        >
          Restablecer supuestos
        </button>
      </div>
    </div>
  );
}
