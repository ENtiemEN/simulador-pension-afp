/** Un único origen para la vista previa, el PDF y el Excel: las cifras siempre coinciden. */
import type { Estado, Resultado } from "../modelo/motor";
import { simular } from "../modelo/motor";
import type { Etapa, Supuestos } from "../modelo/parametros";
import { diagnosticar } from "../modelo/diagnostico";
import { ahorroIndexado, comparar, tasasIndexado } from "../modelo/inversion";
import { NOMBRE_TIPO } from "../components/etapas";
import { anios, pct, soles } from "../components/formato";

export const ESTADO: Record<Estado, string> = { aporta: "Aporta", laguna: "Laguna", completo: "Sin nuevos aportes", "sin-obligacion": "Sin aporte", "sin-ingreso": "Sin ingreso" };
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
  analisis: string[];
  indexado: { indice: string; filas: { concepto: string; afp: number; indexado: number }[]; notas: string[] };
  comparacion: Columna[]; // vacía si no se eligió otro caso
}

export interface DatosExportar {
  s: Supuestos;
  nombre: string;
  elegidos: { id: string; nombre: string; s: Supuestos }[];
}

const PAGO: Record<Etapa["pago"], string> = { sueldo: "sueldo en planilla", honorarios: "honorarios", dividendos: "dividendos" };
const INDICE = { global: "Acciones globales (MSCI ACWI)", sp500: "S&P 500", propio: "Valores propios" };

/** Una etapa en una línea: "S/ 9,000, +5.00 % cada 4 años, se paga con dividendos". */
export function describirEtapa(e: Etapa): string {
  const partes = [soles(e.ingreso)];
  if (e.aumento.pct > 0) partes.push(`+${pct(e.aumento.pct, 2)} cada ${anios(e.aumento.cadaAnios)}`);
  if (e.tipo === "empresario") {
    partes.push(`se paga con ${PAGO[e.pago]}${e.pago === "sueldo" ? ` de ${soles(Math.min(e.sueldoPlanilla, e.ingreso))}` : ""}`);
    if (e.capital > 0) partes.push(`capital de ${soles(e.capital)}`);
    if (e.mesesSinIngreso > 0) partes.push(`${e.mesesSinIngreso} meses sin ingreso`);
  }
  return partes.join(", ");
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
    T("Carrera", [...new Set(r.filas.map((f) => NOMBRE_TIPO[f.tipo]))].join(", ")),
    S("Ingreso mensual inicial", s.etapas[0].ingreso),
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

export function armarReporte({ s, nombre, elegidos }: DatosExportar, fecha: string): Reporte {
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
  const aparte = ahorroIndexado(s, r);
  if (aparte > 0) resultados.push(S("Además, en el fondo indexado (sin impuesto)", aparte));
  const c = comparar(s);
  const extra = `ahorro extra de ${pct(c.ahorro.pct, 0)}`;
  const ix = tasasIndexado(s);
  const otros = elegidos.filter((e) => e.id !== "actual");
  return {
    nombre,
    fecha,
    s,
    r,
    resultados,
    entradas: [
      {
        grupo: "Carrera",
        datos: [
          A("Edad de inicio", s.edadInicio),
          ...s.etapas
            .filter((e, i) => i === 0 || (e.edad > s.edadInicio && e.edad < s.edadJubilacion))
            .map((e, i) => T(`Desde los ${i === 0 ? s.edadInicio : e.edad}: ${NOMBRE_TIPO[e.tipo].toLowerCase()}`, describirEtapa(e))),
        ],
      },
      {
        grupo: "Aportes",
        datos: [
          A("Años de aporte", r.anios.aporta),
          A("Años de laguna", r.anios.laguna),
          T("Lagunas", s.lagunas.length ? s.lagunas.map((l) => `desde los ${l.edad}, ${anios(l.anios)}`).join("; ") : "Ninguna"),
          P("Ahorro extra", s.ahorroExtra),
          ...(s.ahorroExtra > 0 ? [T("Destino del ahorro extra", s.destinoExtra === "afp" ? "La AFP" : "Fondo indexado")] : []),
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
    analisis: diagnosticar(s, r).map((h) => h.texto),
    indexado: {
      indice: INDICE[s.indexado.indice],
      filas: [
        { concepto: `El mismo dinero: fondo a los ${s.edadJubilacion}`, afp: c.mismoDinero.afp.fondo, indexado: c.mismoDinero.indexado.fondo },
        { concepto: `El mismo dinero: ingreso mensual hasta los ${s.edadMuerte}`, afp: c.mismoDinero.afp.mensual, indexado: c.mismoDinero.indexado.mensual },
        { concepto: `Con ${extra}: fondo total`, afp: c.ahorro.afp.fondo, indexado: c.ahorro.indexado.fondo },
        { concepto: `Con ${extra}: ingreso mensual`, afp: c.ahorro.afp.mensual, indexado: c.ahorro.indexado.mensual },
      ],
      notas: [
        `${INDICE[s.indexado.indice]}: ${pct(s.indexado.rentUSD, 2)} anual en dólares, ${pct(ix.real, 2)} real en soles después de comisión, con impuesto de ${pct(s.indexado.impuesto, 0)} sobre la ganancia.`,
        "El mismo dinero es una comparación teórica: por ley, el aporte obligatorio no se puede desviar. En el ahorro extra, la columna del indexado suma la AFP obligatoria.",
        ...(c.ahorro.esEjemplo ? ["El ahorro extra es un ejemplo: esta simulación no lo tiene."] : []),
        ...c.capital.map((k) => `Los ${soles(k.monto)} puestos a los ${k.edad} para el negocio valdrían ${soles(k.valor)} a los ${s.edadJubilacion} en el fondo indexado.`),
      ],
    },
    comparacion: otros.length ? elegidos.map((e) => columna(e.nombre, e.s)) : [],
  };
}
