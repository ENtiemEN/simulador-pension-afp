/** Un único origen para la vista previa, el PDF y el Excel: las cifras siempre coinciden. */
import type { Estado, Resultado } from "../modelo/motor";
import { simular } from "../modelo/motor";
import type { Supuestos } from "../modelo/parametros";
import { PRESETS } from "../components/presets";
import { anios, pct, soles } from "../components/formato";

export const ESTADO: Record<Estado, string> = { aporta: "Aporta", laguna: "Laguna", completo: "Sin nuevos aportes", "sin-obligacion": "Sin obligación" };
export const MODALIDAD: Record<Supuestos["modalidad"], string> = { "retiro-programado": "Retiro programado", "renta-vitalicia": "Renta vitalicia", "retiro-95": "Retiro del 95.5 %" };

export interface Dato {
  etiqueta: string;
  valor: number | string;
  tipo: "soles" | "pct" | "anios" | "numero" | "texto";
}

export interface Columna {
  nombre: string;
  s: Supuestos;
  r: Resultado;
  valores: Dato[];
}

export interface Reporte {
  nombre: string;
  fecha: string;
  s: Supuestos;
  r: Resultado;
  resultados: Dato[];
  entradas: { grupo: string; datos: Dato[] }[];
  calculoReal: string;
  avisos: string[];
  comparacion: Columna[];
}

export const texto = (d: Dato): string =>
  typeof d.valor === "string" ? d.valor : d.tipo === "soles" ? soles(d.valor) : d.tipo === "pct" ? pct(d.valor, 2) : d.tipo === "anios" ? anios(d.valor) : String(d.valor);

const S = (etiqueta: string, valor: number): Dato => ({ etiqueta, valor, tipo: "soles" });
const P = (etiqueta: string, valor: number): Dato => ({ etiqueta, valor, tipo: "pct" });
const A = (etiqueta: string, valor: number): Dato => ({ etiqueta, valor, tipo: "anios" });
const T = (etiqueta: string, valor: string): Dato => ({ etiqueta, valor, tipo: "texto" });

/** Filas de la comparación entre escenarios (también en la pantalla Escenarios). */
export function filasComparacion(s: Supuestos, r: Resultado): Dato[] {
  return [
    S("Pensión mensual", r.pensionMensual),
    S("Pensión anual", r.pensionAnual),
    S("Fondo acumulado al jubilarse", r.fondoJubilacion),
    S("Total aportado", r.totalAportado),
    S("Intereses ganados", r.fondoJubilacion - r.totalAportado - s.saldoInicial),
    S("Ingreso mensual inicial", s.ingresoInicial),
    S("Último ingreso mensual", r.ultimoIngreso),
    P("Pensión / último ingreso", r.tasaReemplazo),
    A("Años de aporte", r.anios.aporta),
    A("Años sin aportar", r.anios.laguna + r.anios.sinAporte),
    P("Tasa de interés efectiva", r.tasas.efectiva),
    P("Inflación", s.inflacion),
    P("Tasa de interés real", r.tasas.real),
  ];
}

export const columna = (nombre: string, s: Supuestos): Columna => {
  const r = simular(s);
  return { nombre, s, r, valores: filasComparacion(s, r) };
};

export function armarReporte({ s, nombre, modificado }: { s: Supuestos; nombre: string; modificado: boolean }, fecha: string): Reporte {
  const r = simular(s);
  const t = r.tasas;
  const es95 = s.modalidad === "retiro-95";
  const avisos: string[] = ["Los montos están en soles de hoy: ya se descontó la inflación.", "Es una proyección con supuestos constantes, no una promesa de pensión."];
  if (r.pensionMensual > r.pensionPropia) avisos.unshift(`La pensión es la mínima legal. Solo con el fondo serían ${soles(r.pensionPropia)} al mes.`);
  if (s.fondo === "ciclo") avisos.push("Con fondo por edad, la tasa mostrada es la de la edad de inicio.");
  const resultados = [
    S(es95 ? "Equivalente mensual" : "Pensión mensual estimada", r.pensionMensual),
    S(es95 ? "Equivalente anual" : "Pensión anual estimada", r.pensionAnual),
    S(`Fondo acumulado a los ${s.edadJubilacion} años`, r.fondoJubilacion),
    S(`El mismo fondo en soles de ${r.anioJubilacion}`, r.fondoJubilacionNominal),
    S("Total aportado", r.totalAportado),
    S("Intereses ganados", r.fondoJubilacion - r.totalAportado - s.saldoInicial),
    P("Pensión / último ingreso", r.tasaReemplazo),
    S(`Total cobrado hasta los ${s.edadMuerte} años`, r.totalCobrado),
    S("Herencia", r.herencia),
  ];
  if (es95) resultados.splice(2, 0, S("Pago único (95.5 %)", r.pagoUnico));
  return {
    nombre,
    fecha,
    s,
    r,
    resultados,
    entradas: [
      {
        grupo: "Trabajo",
        datos: [
          T("Tipo de afiliado", s.tipoAfiliado === "dependiente" ? "Dependiente (aporta 10 %)" : "Independiente (2 % a 5 % por ley)"),
          A("Edad de inicio", s.edadInicio),
          S("Ingreso mensual inicial", s.ingresoInicial),
          T("Aumento periódico", s.aumento.pct > 0 ? `${pct(s.aumento.pct, 2)} real cada ${anios(s.aumento.cadaAnios)}` : "Ninguno"),
          T("Ascensos", s.ascensos.length ? s.ascensos.map((a) => `${a.edad} años: ${soles(a.monto)}`).join("; ") : "Ninguno"),
        ],
      },
      {
        grupo: "Aportes",
        datos: [
          A("Años de aporte", r.anios.aporta),
          A("Años de laguna", r.anios.laguna),
          T("Lagunas", s.lagunas.length ? s.lagunas.map((l) => `desde los ${l.edad}, ${anios(l.anios)}`).join("; ") : "Ninguna"),
          P("Aporte voluntario", s.voluntario),
          S("Saldo actual", s.saldoInicial),
          A("Años ya aportados", s.aniosAportadosPrevios),
        ],
      },
      {
        grupo: "Tasas",
        datos: [
          T("Fondo", s.fondo === "ciclo" ? "Por edad (3, 2 y 1)" : `Fondo ${s.fondo}`),
          P(`Tasa de interés ${s.tipoTasa}`, t.ingresada),
          P("Inflación", s.inflacion),
          P(`Tasa real (${s.metodoReal === "simple" ? "interés menos inflación" : "Fisher"})`, t.real),
          P("Comisión sobre el saldo", s.comision),
          P("Tasa real después de comisión", t.neta),
        ],
      },
      {
        grupo: "Jubilación",
        datos: [
          A("Edad de jubilación", s.edadJubilacion),
          T("Forma de cobro", MODALIDAD[s.modalidad]),
          s.modalidad === "renta-vitalicia" ? P("Tasa real de la renta vitalicia", s.tasaRentaVitalicia) : P("Interés real en la jubilación", s.rentRetiroProgramado),
          A("Edad de fallecimiento", s.edadMuerte),
          S("Pensión mínima", s.pensionMinima),
        ],
      },
    ],
    calculoReal: s.metodoReal === "simple" ? `${pct(t.efectiva, 2)} - ${pct(s.inflacion, 2)} = ${pct(t.real, 2)}` : `(1 + ${pct(t.efectiva, 2)}) / (1 + ${pct(s.inflacion, 2)}) - 1 = ${pct(t.real, 2)}`,
    avisos,
    comparacion: [...PRESETS.map((p) => columna(p.nombre, p.s)), ...(modificado ? [columna(nombre, s)] : [])],
  };
}
