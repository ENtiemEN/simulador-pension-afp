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
import type { Resultado } from "@/modelo/motor";
import type { ResultadoMC } from "@/modelo/montecarlo";
import { soles } from "./ui";

export const SERIES = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)"];
const eje = { stroke: "var(--ink-3)", fontSize: 11, tickLine: false, axisLine: false } as const;
const grid = <CartesianGrid stroke="var(--grid)" vertical={false} />;
const kSoles = (v: number) => (Math.abs(v) >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}k` : `${Math.round(v)}`);

type Item = { name?: string; value?: number | number[]; color?: string; dataKey?: string | number };
function Caja({ active, payload, label, prefijo = "", fmt = soles }: { active?: boolean; payload?: Item[]; label?: string | number; prefijo?: string; fmt?: (v: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-line bg-surface px-3 py-2 text-[12px] shadow-sm">
      <div className="mb-1 font-medium text-ink">
        {prefijo}
        {label}
      </div>
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center gap-2 text-ink-2">
          <span className="inline-block h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span>{p.name}</span>
          <span className="num ml-auto pl-3 font-medium text-ink">
            {Array.isArray(p.value) ? `${fmt(p.value[0])} – ${fmt(p.value[1])}` : fmt(p.value ?? 0)}
          </span>
        </div>
      ))}
    </div>
  );
}

export function Leyenda({ items }: { items: { nombre: string; color: string; linea?: boolean }[] }) {
  return (
    <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-2">
      {items.map((i) => (
        <span key={i.nombre} className="inline-flex items-center gap-1.5">
          <span className={i.linea ? "inline-block h-0.5 w-3.5" : "inline-block h-2.5 w-2.5 rounded-sm"} style={{ background: i.color }} />
          {i.nombre}
        </span>
      ))}
    </div>
  );
}

/** Composición del fondo: aportes acumulados vs. rentabilidad acumulada. */
export function GraficoFondo({ r }: { r: Resultado }) {
  let ap = 0;
  const datos = r.filas.map((f) => {
    ap += f.aporteObligatorio + f.aporteVoluntario;
    return { edad: f.edad, aportes: ap, rentabilidad: Math.max(0, f.saldo - ap) };
  });
  return (
    <div>
      <Leyenda items={[{ nombre: "Lo que aportas", color: SERIES[0] }, { nombre: "Lo que gana el fondo", color: SERIES[1] }]} />
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={datos} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
          {grid}
          <XAxis dataKey="edad" {...eje} />
          <YAxis {...eje} tickFormatter={kSoles} width={44} />
          <Tooltip content={<Caja prefijo="Edad " />} />
          <Area type="monotone" dataKey="aportes" name="Aportes" stackId="1" stroke={SERIES[0]} strokeWidth={2} fill={SERIES[0]} fillOpacity={0.85} />
          <Area type="monotone" dataKey="rentabilidad" name="Rentabilidad" stackId="1" stroke={SERIES[1]} strokeWidth={2} fill={SERIES[1]} fillOpacity={0.75} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Pensión mensual por edad durante la jubilación. */
export function GraficoPension({ r, minima, modalidad }: { r: Resultado; minima: number; modalidad: string }) {
  const datos = r.jubilacion.map((j) => ({ edad: j.edad, pension: j.pensionMensual }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={datos} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
        {grid}
        <XAxis dataKey="edad" {...eje} />
        <YAxis {...eje} tickFormatter={kSoles} width={44} domain={[0, "auto"]} />
        <Tooltip content={<Caja prefijo="Edad " />} />
        <ReferenceLine y={minima} stroke="var(--ink-3)" strokeDasharray="4 4" label={{ value: `Pensión mínima ${soles(minima)}`, position: "insideBottomRight", fontSize: 10, fill: "var(--ink-3)" }} />
        <Line type="stepAfter" dataKey="pension" name={modalidad === "retiro-95" ? "Equivalente mensual" : "Pensión mensual"} stroke={SERIES[0]} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Saldo de varias estrategias (comparador). */
export function GraficoComparar({ estrategias }: { estrategias: { nombre: string; r: Resultado }[] }) {
  const edades = new Map<number, Record<string, number>>();
  estrategias.forEach((e, k) => {
    for (const f of e.r.filas) edades.set(f.edad, { ...(edades.get(f.edad) ?? { edad: f.edad }), [`e${k}`]: f.saldo });
    for (const j of e.r.jubilacion) edades.set(j.edad, { ...(edades.get(j.edad) ?? { edad: j.edad }), [`e${k}`]: j.saldo });
  });
  const datos = [...edades.values()].sort((a, b) => a.edad - b.edad);
  return (
    <div>
      <Leyenda items={estrategias.map((e, k) => ({ nombre: e.nombre, color: SERIES[k], linea: true }))} />
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={datos} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
          {grid}
          <XAxis dataKey="edad" {...eje} />
          <YAxis {...eje} tickFormatter={kSoles} width={44} />
          <Tooltip content={<Caja prefijo="Edad " />} />
          {estrategias.map((e, k) => (
            <Line key={k} type="monotone" dataKey={`e${k}`} name={e.nombre} stroke={SERIES[k]} strokeWidth={2} dot={false} connectNulls />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Abanico de Monte Carlo (P10–P90, P25–P75, mediana). */
export function GraficoAbanico({ mc, anioNacimiento }: { mc: ResultadoMC; anioNacimiento: number }) {
  const datos = mc.abanico.map((a) => ({
    edad: Math.floor(a.anio + 0.5 - anioNacimiento),
    ext: [a.p10, a.p90],
    int: [a.p25, a.p75],
    p50: a.p50,
  }));
  return (
    <div>
      <Leyenda items={[{ nombre: "Mediana", color: SERIES[0], linea: true }, { nombre: "50 % de los casos", color: "color-mix(in oklab, var(--series-1) 35%, white)" }, { nombre: "80 % de los casos", color: "color-mix(in oklab, var(--series-1) 15%, white)" }]} />
      <ResponsiveContainer width="100%" height={280}>
        <ComposedChart data={datos} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
          {grid}
          <XAxis dataKey="edad" {...eje} />
          <YAxis {...eje} tickFormatter={kSoles} width={44} />
          <Tooltip content={<Caja prefijo="Edad " />} />
          <Area dataKey="ext" name="P10–P90" stroke="none" fill="var(--series-1)" fillOpacity={0.15} />
          <Area dataKey="int" name="P25–P75" stroke="none" fill="var(--series-1)" fillOpacity={0.3} />
          <Line dataKey="p50" name="Mediana" stroke={SERIES[0]} strokeWidth={2} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Histograma({ mc, minima }: { mc: ResultadoMC; minima: number }) {
  const datos = mc.histograma.map((h) => ({ centro: (h.desde + h.hasta) / 2, rango: `${soles(h.desde)} – ${soles(h.hasta)}`, casos: h.cantidad }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={datos} margin={{ top: 10, right: 8, left: 0, bottom: 0 }} barCategoryGap={2}>
        {grid}
        <XAxis dataKey="centro" {...eje} tickFormatter={kSoles} interval={3} />
        <YAxis {...eje} width={36} />
        <Tooltip
          cursor={{ fill: "var(--grid)" }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <div className="rounded-md border border-line bg-surface px-3 py-2 text-[12px] shadow-sm">
                <div className="font-medium">{payload[0].payload.rango}</div>
                <div className="text-ink-2">{payload[0].payload.casos} de {mc.n} simulaciones</div>
              </div>
            ) : null
          }
        />
        <ReferenceLine x={minima} stroke="var(--ink-3)" strokeDasharray="4 4" />
        <Bar dataKey="casos" name="Simulaciones" fill={SERIES[0]} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Flujo de caja del "proyecto AFP": aportes (−) y cobros (+). */
export function GraficoFlujos({ r, anioNacimiento }: { r: Resultado; anioNacimiento: number }) {
  let acum = 0;
  const datos = r.evaluacion.flujos.map((f) => {
    acum += f.flujo;
    return { edad: Math.floor(f.anio + 0.5 - anioNacimiento), flujo: f.flujo, acumulado: acum };
  });
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <Leyenda items={[{ nombre: "Aportas (sale dinero)", color: SERIES[1] }, { nombre: "Cobras (entra dinero)", color: SERIES[0] }]} />
        <ResponsiveContainer width="100%" height={230}>
          <BarChart data={datos} margin={{ top: 5, right: 8, left: 0, bottom: 0 }} barCategoryGap={1}>
            {grid}
            <XAxis dataKey="edad" {...eje} />
            <YAxis {...eje} tickFormatter={kSoles} width={44} />
            <Tooltip cursor={{ fill: "var(--grid)" }} content={<Caja prefijo="Edad " />} />
            <ReferenceLine y={0} stroke="var(--ink-3)" />
            <Bar dataKey="flujo" name="Flujo del año">
              {datos.map((d, i) => (
                <Cell key={i} fill={d.flujo < 0 ? SERIES[1] : SERIES[0]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div>
        <Leyenda items={[{ nombre: "Flujo acumulado (sin descontar)", color: "var(--ink)", linea: true }]} />
        <ResponsiveContainer width="100%" height={230}>
          <LineChart data={datos} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
            {grid}
            <XAxis dataKey="edad" {...eje} />
            <YAxis {...eje} tickFormatter={kSoles} width={44} />
            <Tooltip content={<Caja prefijo="Edad " />} />
            <ReferenceLine y={0} stroke="var(--ink-3)" />
            <Line dataKey="acumulado" name="Acumulado" stroke="var(--ink)" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
