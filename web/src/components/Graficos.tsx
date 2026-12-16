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
import type { Estado, Resultado } from "@/modelo/motor";
import type { ResultadoMC } from "@/modelo/montecarlo";
import type { Supuestos } from "@/modelo/parametros";
import type { TipoTrabajo } from "@/modelo/parametros";
import { COLOR_TIPO, NOMBRE_TIPO } from "./etapas";
import { soles } from "./formato";

export const SERIES = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)"];
const ACENTO = "var(--accent)";
const NEUTRO = "var(--neutral-1)";
const eje = { stroke: "var(--ink-3)", fontSize: 11, tickLine: false, axisLine: false } as const;
const grid = <CartesianGrid stroke="var(--grid)" vertical={false} />;

/** Eje en miles sin repetir etiquetas (1.5k, 2k, 2.5k…). */
const kSoles = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e6) return `${(v / 1e6).toLocaleString("es-PE", { maximumFractionDigits: 2 })} M`;
  if (a >= 1000) return `${(v / 1000).toLocaleString("es-PE", { maximumFractionDigits: a < 10000 ? 1 : 0 })}k`;
  return `${Math.round(v)}`;
};

type Item = { name?: string; value?: number | number[]; color?: string; dataKey?: string | number };
function Caja({ active, payload, label, prefijo = "" }: { active?: boolean; payload?: Item[]; label?: string | number; prefijo?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-44 rounded-lg border border-line bg-surface px-3 py-2 text-[12px] shadow-[0_8px_24px_rgba(31,27,22,0.08)]">
      <div className="mb-1 text-ink-3">
        {prefijo}
        {label}
      </div>
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center gap-2 py-0.5 text-ink-2">
          <span className="inline-block h-2 w-2 rounded-sm" style={{ background: p.color }} />
          <span>{p.name}</span>
          <span className="num ml-auto pl-4 text-ink">{Array.isArray(p.value) ? `${soles(p.value[0])} – ${soles(p.value[1])}` : soles(p.value ?? 0)}</span>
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

type Alto = number | `${number}%`;
const MARGEN = { top: 8, right: 8, left: 0, bottom: 0 };
const EJE_Y = 48;

/** Marcas de edad cada 5 años, más los extremos si no quedan pegados. */
function marcas(desde: number, hasta: number) {
  const m = [desde];
  for (let e = Math.ceil((desde + 3) / 5) * 5; e <= hasta - 3; e += 5) m.push(e);
  return [...m, hasta];
}

/* ---------- Fondo: crece hasta jubilarse y luego se va pagando ---------- */
export function GraficoFondo({ r, s, alto = "100%" }: { r: Resultado; s: Supuestos; alto?: Alto }) {
  let puesto = s.saldoInicial;
  const datos: { edad: number; puesto?: number; interes?: number; resto?: number }[] = [{ edad: s.edadInicio, puesto, interes: 0 }];
  for (const f of r.filas) {
    puesto += f.aporteObligatorio + f.aporteVoluntario;
    datos.push({ edad: f.edad + 1, puesto: Math.min(puesto, f.saldo), interes: Math.max(0, f.saldo - puesto) });
  }
  if (s.modalidad === "retiro-programado") {
    datos[datos.length - 1].resto = r.fondoJubilacion;
    for (const j of r.jubilacion) datos.push({ edad: j.edad + 1, resto: j.saldo });
  } else datos.push({ edad: s.edadMuerte });
  return (
    <ResponsiveContainer width="100%" height={alto}>
      <AreaChart data={datos} margin={MARGEN}>
        {grid}
        <XAxis dataKey="edad" type="number" domain={[s.edadInicio, s.edadMuerte]} ticks={marcas(s.edadInicio, s.edadMuerte)} interval={0} {...eje} />
        <YAxis {...eje} tickFormatter={kSoles} width={EJE_Y} />
        <Tooltip content={<Caja prefijo="A los " />} cursor={{ stroke: "var(--line-2)" }} />
        <ReferenceLine x={s.edadJubilacion} stroke="var(--ink-3)" strokeDasharray="3 4" />
        <Area isAnimationActive={false} type="linear" dataKey="puesto" name="Aportes" stackId="1" stroke={NEUTRO} strokeWidth={1.5} fill="var(--neutral-2)" fillOpacity={1} />
        <Area isAnimationActive={false} type="linear" dataKey="interes" name="Intereses" stackId="1" stroke={ACENTO} strokeWidth={2} fill={ACENTO} fillOpacity={0.2} />
        <Area isAnimationActive={false} type="linear" dataKey="resto" name="Saldo por cobrar" stroke={ACENTO} strokeWidth={1.5} strokeDasharray="4 3" fill={ACENTO} fillOpacity={0.06} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/* ---------- Ingresos: sueldo de cada año; en blanco cuando no tiene ---------- */
export function GraficoIngresos({ r, alto = "100%" }: { r: Resultado; alto?: Alto }) {
  return (
    <ResponsiveContainer width="100%" height={alto}>
      <BarChart data={r.filas} margin={MARGEN} barCategoryGap={2}>
        {grid}
        <XAxis dataKey="edad" {...eje} interval={4} />
        <YAxis {...eje} tickFormatter={kSoles} width={EJE_Y} />
        <Tooltip content={<Caja prefijo="A los " />} cursor={{ fill: "var(--grid)" }} />
        <Bar isAnimationActive={false} dataKey="ingreso" name="Ingreso mensual" radius={[3, 3, 0, 0]}>
          {r.filas.map((f) => (
            <Cell key={f.edad} fill={COLOR_TIPO[f.tipo]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ---------- Línea de vida: comparte el eje de edad con el gráfico del fondo ---------- */
const tinte = (c: string) => `color-mix(in srgb, ${c} 22%, var(--surface-1))`;
const SIN_APORTE: Partial<Record<Estado, string>> = { laguna: "Laguna", completo: "Sin nuevos aportes", "sin-obligacion": "Sin aporte", "sin-ingreso": "Sin ingreso" };

export function LineaDeVida({ r, s }: { r: Resultado; s: Supuestos }) {
  const tramos: { estado: Estado | "jubilado"; tipo?: TipoTrabajo; desde: number; hasta: number }[] = [];
  for (const f of r.filas) {
    const u = tramos.at(-1);
    if (u && u.estado === f.estado && (u.tipo === f.tipo || f.estado === "laguna")) u.hasta = f.edad + 1;
    else tramos.push({ estado: f.estado, tipo: f.tipo, desde: f.edad, hasta: f.edad + 1 });
  }
  tramos.push({ estado: "jubilado", desde: s.edadJubilacion, hasta: s.edadMuerte });
  const total = s.edadMuerte - s.edadInicio;
  return (
    <div className="flex h-7 shrink-0 gap-0.5 overflow-hidden rounded-md" style={{ marginLeft: EJE_Y, marginRight: MARGEN.right }}>
      {tramos.map((t) => {
        const sin = t.estado === "jubilado" ? undefined : SIN_APORTE[t.estado];
        const tipo = t.tipo && t.estado !== "laguna" ? NOMBRE_TIPO[t.tipo] : "";
        const nombre = t.estado === "jubilado" ? "Jubilación" : [tipo, sin].filter(Boolean).join(": ");
        const ancho = ((t.hasta - t.desde) / total) * 100;
        return (
          <div
            key={t.desde}
            title={`${nombre}, de ${t.desde} a ${t.hasta} años`}
            className={`flex items-center justify-center overflow-hidden text-[12px] whitespace-nowrap text-ink ${sin ? "trama" : ""}`}
            style={{ width: `${ancho}%`, background: sin ? undefined : t.tipo ? tinte(COLOR_TIPO[t.tipo]) : "var(--raised)", boxShadow: t.tipo && t.estado !== "laguna" ? `inset 0 -3px 0 ${COLOR_TIPO[t.tipo]}` : undefined }}
          >
            {ancho > 15 && <span className={`truncate px-1 ${sin ? "rounded bg-surface" : ""}`}>{sin && tipo ? sin : nombre}</span>}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- AFP frente a fondo indexado ---------- */
export function GraficoOpciones({ s, afp, indexado, nombres }: { s: Supuestos; afp: number[]; indexado: number[]; nombres: string[] }) {
  const datos = [{ edad: s.edadInicio, afp: s.saldoInicial, indexado: s.saldoInicial }, ...afp.map((v, i) => ({ edad: s.edadInicio + i + 1, afp: v, indexado: indexado[i] }))];
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={datos} margin={MARGEN}>
        {grid}
        <XAxis dataKey="edad" type="number" domain={[s.edadInicio, s.edadJubilacion]} ticks={marcas(s.edadInicio, s.edadJubilacion)} interval={0} {...eje} />
        <YAxis {...eje} tickFormatter={kSoles} width={EJE_Y} />
        <Tooltip content={<Caja prefijo="A los " />} cursor={{ stroke: "var(--line-2)" }} />
        <Line isAnimationActive={false} type="linear" dataKey="afp" name={nombres[0]} stroke="var(--series-1)" strokeWidth={2} dot={false} />
        <Line isAnimationActive={false} type="linear" dataKey="indexado" name={`${nombres[1]}, antes de impuesto`} stroke="var(--series-2)" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/* ---------- Pensión por edad ---------- */
export function GraficoPension({ r, minima, modalidad, alto = "100%" }: { r: Resultado; minima: number; modalidad: string; alto?: Alto }) {
  const datos = r.jubilacion.map((j) => ({ edad: j.edad, pension: j.pensionMensual }));
  return (
    <ResponsiveContainer width="100%" height={alto}>
      <LineChart data={datos} margin={MARGEN}>
        {grid}
        <XAxis dataKey="edad" {...eje} interval={3} />
        <YAxis {...eje} tickFormatter={kSoles} width={48} domain={[0, "auto"]} />
        <Tooltip content={<Caja prefijo="A los " />} cursor={{ stroke: "var(--line-2)" }} />
        <ReferenceLine y={minima} stroke="var(--ink-3)" strokeDasharray="3 4" label={{ value: `mínima ${soles(minima)}`, position: "insideBottomRight", fontSize: 11, fill: "var(--ink-3)" }} />
        <Line isAnimationActive={false} type="stepAfter" dataKey="pension" name={modalidad === "retiro-95" ? "Equivalente mensual" : "Pensión mensual"} stroke={ACENTO} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/* ---------- Comparador ---------- */
export function GraficoComparar({ series }: { series: { id: string; nombre: string; color: string; r: Resultado; s: Supuestos }[] }) {
  const edades = new Map<number, Record<string, number>>();
  const poner = (edad: number, id: string, v: number) => edades.set(edad, { ...(edades.get(edad) ?? { edad }), [id]: v });
  for (const x of series) {
    poner(x.s.edadInicio, x.id, x.s.saldoInicial);
    for (const f of x.r.filas) poner(f.edad + 1, x.id, f.saldo);
  }
  const datos = [...edades.values()].sort((a, b) => a.edad - b.edad);
  const desde = datos[0]?.edad ?? 25;
  const hasta = datos.at(-1)?.edad ?? 65;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={datos} margin={MARGEN}>
        {grid}
        <XAxis dataKey="edad" type="number" domain={[desde, hasta]} ticks={marcas(desde, hasta)} interval={0} {...eje} />
        <YAxis {...eje} tickFormatter={kSoles} width={EJE_Y} />
        <Tooltip content={<Caja prefijo="A los " />} cursor={{ stroke: "var(--line-2)" }} />
        {series.map((x) => (
          <Line isAnimationActive={false} key={x.id} type="linear" dataKey={x.id} name={x.nombre} stroke={x.color} strokeWidth={2} dot={false} connectNulls />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

/* ---------- Riesgo ---------- */
export function GraficoAbanico({ mc, s }: { mc: ResultadoMC; s: Supuestos }) {
  const x0 = s.saldoInicial;
  const datos = [{ edad: s.edadInicio, ext: [x0, x0], int: [x0, x0], p50: x0 }, ...mc.abanico.map((a) => ({ edad: a.edad + 1, ext: [a.p10, a.p90], int: [a.p25, a.p75], p50: a.p50 }))];
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={datos} margin={MARGEN}>
        {grid}
        <XAxis dataKey="edad" type="number" domain={[s.edadInicio, s.edadJubilacion]} ticks={marcas(s.edadInicio, s.edadJubilacion)} interval={0} {...eje} />
        <YAxis {...eje} tickFormatter={kSoles} width={48} />
        <Tooltip content={<Caja prefijo="A los " />} cursor={{ stroke: "var(--line-2)" }} />
        <Area isAnimationActive={false} dataKey="ext" name="8 de cada 10 casos" stroke="none" fill={ACENTO} fillOpacity={0.08} />
        <Area isAnimationActive={false} dataKey="int" name="5 de cada 10 casos" stroke="none" fill={ACENTO} fillOpacity={0.16} />
        <Line isAnimationActive={false} dataKey="p50" name="Caso típico" stroke={ACENTO} strokeWidth={2} dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function Histograma({ mc }: { mc: ResultadoMC }) {
  const datos = mc.histograma.map((h) => ({ centro: (h.desde + h.hasta) / 2, rango: `${soles(h.desde)} – ${soles(h.hasta)}`, casos: h.cantidad, enMediana: mc.pension.p50 >= h.desde && mc.pension.p50 < h.hasta }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={datos} margin={MARGEN} barCategoryGap={2}>
        {grid}
        <XAxis dataKey="centro" {...eje} tickFormatter={kSoles} interval={5} />
        <YAxis {...eje} width={32} />
        <Tooltip
          cursor={{ fill: "var(--grid)" }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <div className="rounded-lg border border-line bg-surface px-3 py-2 text-[12px] shadow-[0_8px_24px_rgba(31,27,22,0.08)]">
                <div className="num text-ink">{payload[0].payload.rango}</div>
                <div className="text-ink-2">
                  {payload[0].payload.casos} de {mc.n} simulaciones
                </div>
              </div>
            ) : null
          }
        />
        <Bar isAnimationActive={false} dataKey="casos" radius={[3, 3, 0, 0]}>
          {datos.map((d, i) => (
            <Cell key={i} fill={d.enMediana ? ACENTO : NEUTRO} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ---------- Evaluación como proyecto ---------- */
export function GraficoFlujos({ r, s, vista }: { r: Resultado; s: Supuestos; vista: "flujo" | "acumulado" }) {
  const datos = r.evaluacion.flujos.reduce<{ edad: number; flujo: number; acumulado: number }[]>((l, f) => {
    l.push({ edad: s.edadInicio + f.anio - s.anioInicio, flujo: f.flujo, acumulado: (l.at(-1)?.acumulado ?? 0) + f.flujo });
    return l;
  }, []);
  const comun = (
    <>
      {grid}
      <XAxis dataKey="edad" {...eje} interval={4} />
      <YAxis {...eje} tickFormatter={kSoles} width={EJE_Y} />
      <ReferenceLine y={0} stroke="var(--ink-3)" />
      <Tooltip cursor={{ fill: "var(--grid)", stroke: "var(--line-2)" }} content={<Caja prefijo="A los " />} />
    </>
  );
  return (
    <ResponsiveContainer width="100%" height="100%">
      {vista === "flujo" ? (
        <BarChart data={datos} margin={MARGEN} barCategoryGap={2}>
          {comun}
          <Bar isAnimationActive={false} dataKey="flujo" name="Flujo del año">
            {datos.map((d) => (
              <Cell key={d.edad} fill={d.flujo < 0 ? NEUTRO : ACENTO} />
            ))}
          </Bar>
        </BarChart>
      ) : (
        <LineChart data={datos} margin={MARGEN}>
          {comun}
          <Line isAnimationActive={false} dataKey="acumulado" name="Acumulado" stroke={ACENTO} strokeWidth={2} dot={false} />
        </LineChart>
      )}
    </ResponsiveContainer>
  );
}
