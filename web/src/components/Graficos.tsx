"use client";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Regimen, Resultado } from "@/modelo/motor";
import type { ResultadoMC } from "@/modelo/montecarlo";
import type { Supuestos } from "@/modelo/parametros";
import { soles } from "./ui";

export const SERIES = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)"];
/** Sin animación si el usuario pidió reducir el movimiento. */
const ANIM = typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ACENTO = "var(--accent)";
const NEUTRO = "var(--neutral-1)";
const eje = { stroke: "var(--ink-3)", fontSize: 11, fontFamily: "var(--font-mono)", tickLine: false, axisLine: false } as const;
const grid = <CartesianGrid stroke="var(--grid)" vertical={false} />;

/** Eje en miles sin repetir etiquetas (1.5k, 2k, 2.5k…). */
const kSoles = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e6) return `${(v / 1e6).toLocaleString("es-PE", { maximumFractionDigits: 1 })} M`;
  if (a >= 1000) return `${(v / 1000).toLocaleString("es-PE", { maximumFractionDigits: a < 10000 ? 1 : 0 })}k`;
  return `${Math.round(v)}`;
};

type Item = { name?: string; value?: number | number[]; color?: string; dataKey?: string | number };
function Caja({ active, payload, label, prefijo = "" }: { active?: boolean; payload?: Item[]; label?: string | number; prefijo?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-44 rounded-lg border border-line bg-surface px-3 py-2 text-[12px] shadow-[0_8px_24px_rgba(31,27,22,0.08)]">
      <div className="mb-1 font-mono text-[11px] text-ink-3">
        {prefijo}
        {label}
      </div>
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center gap-2 py-0.5 text-ink-2">
          <span className="inline-block h-2 w-2 rounded-sm" style={{ background: p.color }} />
          <span>{p.name}</span>
          <span className="num ml-auto pl-4 font-mono text-ink">{Array.isArray(p.value) ? `${soles(p.value[0])} – ${soles(p.value[1])}` : soles(p.value ?? 0)}</span>
        </div>
      ))}
    </div>
  );
}

export function Leyenda({ items }: { items: { nombre: string; color: string; linea?: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-ink-2">
      {items.map((i) => (
        <span key={i.nombre} className="inline-flex items-center gap-2">
          <span className={i.linea ? "inline-block h-0.5 w-4" : "inline-block h-2.5 w-2.5 rounded-sm"} style={{ background: i.color }} />
          {i.nombre}
        </span>
      ))}
    </div>
  );
}

/* ---------- Gráfico principal: composición del fondo ---------- */
export function GraficoFondo({ r, alto = 340 }: { r: Resultado; alto?: number | `${number}%` }) {
  let ap = 0;
  const datos = r.filas.map((f) => {
    ap += f.aporteObligatorio + f.aporteVoluntario;
    return { edad: f.edad, aportes: ap, rentabilidad: Math.max(0, f.saldo - ap) };
  });
  return (
    <ResponsiveContainer width="100%" height={alto}>
      <AreaChart data={datos} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
        {grid}
        <XAxis dataKey="edad" {...eje} interval={4} />
        <YAxis {...eje} tickFormatter={kSoles} width={48} />
        <Tooltip content={<Caja prefijo="Edad " />} cursor={{ stroke: "var(--line-2)" }} />
        <Area isAnimationActive={ANIM} type="monotone" dataKey="aportes" name="Lo que aporto" stackId="1" stroke={NEUTRO} strokeWidth={1.5} fill="var(--neutral-2)" fillOpacity={1} />
        <Area isAnimationActive={ANIM} type="monotone" dataKey="rentabilidad" name="Lo que gana el fondo" stackId="1" stroke={ACENTO} strokeWidth={2} fill={ACENTO} fillOpacity={0.16} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/* ---------- Línea de vida: etapas por edad ---------- */
const ETAPA: Record<Regimen | "jubilado", { nombre: string; fondo: string; texto: string }> = {
  independiente: { nombre: "Independiente", fondo: "var(--neutral-2)", texto: "var(--ink-2)" },
  "empresario-honorarios": { nombre: "Empresario (honorarios)", fondo: "var(--neutral-1)", texto: "var(--ink)" },
  "empresario-sueldo": { nombre: "Empresario con sueldo", fondo: "var(--neutral-1)", texto: "var(--ink)" },
  "empresario-dividendos": { nombre: "Empresario con dividendos", fondo: "var(--neutral-1)", texto: "var(--ink)" },
  "sin-ingreso": { nombre: "Sin clientes", fondo: "repeating-linear-gradient(135deg, var(--raised) 0 4px, var(--surface-1) 4px 8px)", texto: "var(--ink-3)" },
  jubilado: { nombre: "Jubilación", fondo: "var(--accent-soft)", texto: "var(--accent)" },
};

export function LineaDeVida({ r, s }: { r: Resultado; s: Supuestos }) {
  type Tramo = { clave: Regimen | "jubilado"; desde: number; hasta: number };
  const tramos: Tramo[] = [];
  const push = (clave: Tramo["clave"], edad: number) => {
    const u = tramos[tramos.length - 1];
    if (u && u.clave === clave) u.hasta = edad + 1;
    else tramos.push({ clave, desde: edad, hasta: edad + 1 });
  };
  for (const f of r.filas) push(f.regimen, f.edad);
  for (let e = s.edadJubilacion; e < s.edadMuerte; e++) push("jubilado", e);
  const inicio = tramos[0]?.desde ?? 24;
  const total = (tramos.at(-1)?.hasta ?? 87) - inicio;
  return (
    <div>
      <div className="flex h-9 w-full gap-0.5 overflow-hidden rounded-md">
        {tramos.map((t, i) => {
          const e = ETAPA[t.clave];
          const ancho = ((t.hasta - t.desde) / total) * 100;
          return (
            <div
              key={i}
              title={`${e.nombre}: ${t.desde}–${t.hasta} años`}
              className="flex items-center overflow-hidden px-2 text-[11px] whitespace-nowrap"
              style={{ width: `${ancho}%`, background: e.fondo, color: e.texto }}
            >
              {ancho > 9 ? e.nombre : ""}
            </div>
          );
        })}
      </div>
      <div className="relative mt-1.5 h-4 font-mono text-[11px] text-ink-3">
        {tramos.map((t, i) => (
          <span key={i} className="absolute -translate-x-1/2" style={{ left: `${((t.desde - inicio) / total) * 100}%` }}>
            {i === 0 ? "" : t.desde}
          </span>
        ))}
        <span className="absolute left-0">{inicio}</span>
        <span className="absolute right-0">{s.edadMuerte}</span>
      </div>
    </div>
  );
}

/* ---------- Pensión por edad ---------- */
export function GraficoPension({ r, minima, modalidad, alto = 200 }: { r: Resultado; minima: number; modalidad: string; alto?: number | `${number}%` }) {
  const datos = r.jubilacion.map((j) => ({ edad: j.edad, pension: j.pensionMensual }));
  return (
    <ResponsiveContainer width="100%" height={alto}>
      <LineChart data={datos} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
        {grid}
        <XAxis dataKey="edad" {...eje} interval={3} />
        <YAxis {...eje} tickFormatter={kSoles} width={48} domain={[0, "auto"]} />
        <Tooltip content={<Caja prefijo="Edad " />} cursor={{ stroke: "var(--line-2)" }} />
        <ReferenceLine y={minima} stroke="var(--ink-3)" strokeDasharray="3 4" label={{ value: `mínima ${soles(minima)}`, position: "insideBottomRight", fontSize: 11, fill: "var(--ink-3)", fontFamily: "var(--font-mono)" }} />
        <Line isAnimationActive={ANIM} type="stepAfter" dataKey="pension" name={modalidad === "retiro-95" ? "Equivalente mensual" : "Pensión mensual"} stroke={ACENTO} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/* ---------- Comparador ---------- */
export function GraficoComparar({ estrategias }: { estrategias: { nombre: string; r: Resultado }[] }) {
  const edades = new Map<number, Record<string, number>>();
  estrategias.forEach((e, k) => {
    for (const f of e.r.filas) edades.set(f.edad, { ...(edades.get(f.edad) ?? { edad: f.edad }), [`e${k}`]: f.saldo });
    for (const j of e.r.jubilacion) edades.set(j.edad, { ...(edades.get(j.edad) ?? { edad: j.edad }), [`e${k}`]: j.saldo });
  });
  const datos = [...edades.values()].sort((a, b) => a.edad - b.edad);
  return (
    <ResponsiveContainer width="100%" height={320}>
      <LineChart data={datos} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
        {grid}
        <XAxis dataKey="edad" {...eje} interval={5} />
        <YAxis {...eje} tickFormatter={kSoles} width={48} />
        <Tooltip content={<Caja prefijo="Edad " />} cursor={{ stroke: "var(--line-2)" }} />
        {estrategias.map((e, k) => (
          <Line isAnimationActive={ANIM} key={k} type="monotone" dataKey={`e${k}`} name={e.nombre} stroke={SERIES[k]} strokeWidth={2} dot={false} connectNulls />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

/* ---------- Riesgo ---------- */
export function GraficoAbanico({ mc, anioNacimiento, alto = 320 }: { mc: ResultadoMC; anioNacimiento: number; alto?: number | `${number}%` }) {
  const datos = mc.abanico.map((a) => ({ edad: Math.floor(a.anio + 0.5 - anioNacimiento), ext: [a.p10, a.p90], int: [a.p25, a.p75], p50: a.p50 }));
  return (
    <ResponsiveContainer width="100%" height={alto}>
      <ComposedChart data={datos} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
        {grid}
        <XAxis dataKey="edad" {...eje} interval={4} />
        <YAxis {...eje} tickFormatter={kSoles} width={48} />
        <Tooltip content={<Caja prefijo="Edad " />} cursor={{ stroke: "var(--line-2)" }} />
        <Area isAnimationActive={ANIM} dataKey="ext" name="8 de cada 10 casos" stroke="none" fill={ACENTO} fillOpacity={0.08} />
        <Area isAnimationActive={ANIM} dataKey="int" name="5 de cada 10 casos" stroke="none" fill={ACENTO} fillOpacity={0.16} />
        <Line isAnimationActive={ANIM} dataKey="p50" name="Caso típico" stroke={ACENTO} strokeWidth={2} dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function Histograma({ mc, minima }: { mc: ResultadoMC; minima: number }) {
  const datos = mc.histograma.map((h) => ({ centro: (h.desde + h.hasta) / 2, rango: `${soles(h.desde)} – ${soles(h.hasta)}`, casos: h.cantidad, enMediana: mc.pension.p50 >= h.desde && mc.pension.p50 < h.hasta }));
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={datos} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap={2}>
        {grid}
        <XAxis dataKey="centro" {...eje} tickFormatter={kSoles} interval={5} />
        <YAxis {...eje} width={32} />
        <Tooltip
          cursor={{ fill: "var(--grid)" }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <div className="rounded-lg border border-line bg-surface px-3 py-2 text-[12px] shadow-[0_8px_24px_rgba(31,27,22,0.08)]">
                <div className="num font-mono text-ink">{payload[0].payload.rango}</div>
                <div className="text-ink-2">
                  {payload[0].payload.casos} de {mc.n} simulaciones
                </div>
              </div>
            ) : null
          }
        />
        <ReferenceLine x={minima} stroke="var(--ink-3)" strokeDasharray="3 4" />
        <Bar isAnimationActive={ANIM} dataKey="casos" radius={[3, 3, 0, 0]}>
          {datos.map((d, i) => (
            <Cell key={i} fill={d.enMediana ? ACENTO : NEUTRO} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ---------- Evaluación como proyecto ---------- */
export function GraficoFlujos({ r, anioNacimiento }: { r: Resultado; anioNacimiento: number }) {
  let acum = 0;
  const datos = r.evaluacion.flujos.map((f) => {
    acum += f.flujo;
    return { edad: Math.floor(f.anio + 0.5 - anioNacimiento), flujo: f.flujo, acumulado: acum };
  });
  return (
    <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
      <div>
        <Leyenda items={[{ nombre: "Aporto", color: NEUTRO }, { nombre: "Cobro", color: ACENTO }]} />
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={datos} margin={{ top: 12, right: 4, left: 0, bottom: 0 }} barCategoryGap={1}>
            {grid}
            <XAxis dataKey="edad" {...eje} interval={5} />
            <YAxis {...eje} tickFormatter={kSoles} width={48} />
            <Tooltip cursor={{ fill: "var(--grid)" }} content={<Caja prefijo="Edad " />} />
            <ReferenceLine y={0} stroke="var(--line-2)" />
            <Bar isAnimationActive={ANIM} dataKey="flujo" name="Flujo del año">
              {datos.map((d, i) => (
                <Cell key={i} fill={d.flujo < 0 ? NEUTRO : ACENTO} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div>
        <Leyenda items={[{ nombre: "Acumulado, sin descontar", color: "var(--ink)", linea: true }]} />
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={datos} margin={{ top: 12, right: 4, left: 0, bottom: 0 }}>
            {grid}
            <XAxis dataKey="edad" {...eje} interval={7} />
            <YAxis {...eje} tickFormatter={kSoles} width={48} />
            <Tooltip content={<Caja prefijo="Edad " />} cursor={{ stroke: "var(--line-2)" }} />
            <ReferenceLine y={0} stroke="var(--line-2)" />
            <Line isAnimationActive={ANIM} dataKey="acumulado" name="Acumulado" stroke="var(--ink)" strokeWidth={1.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
