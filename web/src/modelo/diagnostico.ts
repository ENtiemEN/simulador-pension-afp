/** Lectura del caso: frases que salen de volver a simular cambiando una sola cosa. */
import { pct, soles } from "../components/formato";
import { Resultado, simular } from "./motor";
import { APORTES_PENSION_MINIMA, Supuestos } from "./parametros";

export interface Hallazgo {
  tono: "bien" | "atencion" | "idea";
  texto: string;
}

export function diagnosticar(s: Supuestos, r: Resultado): Hallazgo[] {
  const out: Hallazgo[] = [];
  // Se compara la pensión que da el fondo: la mínima legal taparía las diferencias.
  const pension = (x: Partial<Supuestos>) => simular({ ...s, ...x }).pensionPropia;
  const base = r.pensionPropia;

  if (r.ultimoIngreso > 0) {
    const t = r.tasaReemplazo;
    out.push({ tono: t >= 0.4 ? "bien" : "atencion", texto: `Al jubilarse cobraría ${soles(r.pensionMensual)} al mes: ${pct(t, 0)} de su último ingreso (${soles(r.ultimoIngreso)}).` });
  }

  const perdidas: { v: number; texto: (d: string) => string }[] = [];
  if (r.anios.laguna > 0) perdidas.push({ v: pension({ lagunas: [] }) - base, texto: (d) => `Las lagunas (${r.anios.laguna} ${r.anios.laguna === 1 ? "año" : "años"}) le restan ${d} al mes de pensión.` });
  const conDividendos = r.filas.filter((f) => f.pago === "dividendos" && f.ingreso > 0).length;
  if (conDividendos > 0)
    perdidas.push({
      v: pension({ etapas: s.etapas.map((e) => (e.tipo === "empresario" && e.pago === "dividendos" ? { ...e, pago: "sueldo" as const } : e)) }) - base,
      texto: (d) => `Cobrar solo dividendos no genera aporte. Con un sueldo en planilla de ${soles(s.etapas.find((e) => e.tipo === "empresario" && e.pago === "dividendos")!.sueldoPlanilla)} tendría ${d} más al mes.`,
    });
  if (r.filas.some((f) => f.tipo === "empresario" && f.meses < 12 && f.estado !== "laguna"))
    perdidas.push({ v: pension({ etapas: s.etapas.map((e) => ({ ...e, mesesSinIngreso: 0 })) }) - base, texto: (d) => `Los meses sin ingreso al abrir el negocio le restan ${d} al mes de pensión.` });
  perdidas
    .filter((p) => p.v >= 1)
    .sort((a, b) => b.v - a.v)
    .slice(0, 2)
    .forEach((p) => out.push({ tono: "atencion", texto: p.texto(soles(p.v)) }));

  if (!r.accedePensionMinima)
    out.push({ tono: "atencion", texto: `Suma ${r.mesesAporte} aportes mensuales. Le faltan ${APORTES_PENSION_MINIMA - r.mesesAporte} para tener derecho a la pensión mínima de ${soles(s.pensionMinima)}.` });

  const ideas: { v: number; texto: string }[] = [];
  if (s.edadJubilacion + 2 < s.edadMuerte && s.edadJubilacion + 2 <= 75) ideas.push({ v: pension({ edadJubilacion: s.edadJubilacion + 2 }) - base, texto: "jubilarse 2 años después" });
  ideas.push({ v: pension({ ahorroExtra: (s.destinoExtra === "afp" ? s.ahorroExtra : 0) + 0.05, destinoExtra: "afp" }) - base, texto: "aportar a la AFP 5 % más de su ingreso" });
  if (s.fondo === 1 || s.fondo === 2) ideas.push({ v: pension({ fondo: s.fondo === 1 ? 2 : 3 }) - base, texto: `pasar al Fondo ${s.fondo + 1}, con más riesgo` });
  const [a, b] = ideas.filter((i) => i.v >= 1).sort((x, y) => y.v - x.v);
  if (a) out.push({ tono: "idea", texto: `Lo que más subiría su pensión es ${a.texto}: ${soles(a.v)} más al mes.${b ? ` Le sigue ${b.texto}, con ${soles(b.v)} más.` : ""}` });
  return out;
}
