/**
 * Supuestos del simulador. Los montos están en soles de hoy (poder de compra del año de inicio).
 * Cada valor con norma o dato oficial lleva su fuente en FUENTES.
 */

export type Fondo = 1 | 2 | 3;
export type EstrategiaFondo = Fondo | "ciclo";
export type TipoTrabajo = "dependiente" | "independiente" | "empresario";
/** Cómo se paga a sí mismo un empresario: define si aporta y cuánto. */
export type PagoEmpresario = "sueldo" | "honorarios" | "dividendos";
export type Indice = "global" | "sp500" | "propio";
export type Modalidad = "retiro-programado" | "renta-vitalicia" | "retiro-95";
/** Cómo se expresa la tasa de interés ingresada. */
export type TipoTasa = "efectiva" | "nominal";
/** simple: i − π (lo que enuncia la tarea). fisher: (1+i)/(1+π) − 1. */
export type MetodoReal = "simple" | "fisher";

/** Tramo de la carrera: va desde `edad` hasta que empieza la siguiente etapa o la jubilación. */
export interface Etapa {
  edad: number;
  tipo: TipoTrabajo;
  ingreso: number; // mensual, en soles de hoy
  aumento: { pct: number; cadaAnios: number }; // por encima de la inflación
  // Solo se usan si es empresario
  pago: PagoEmpresario;
  sueldoPlanilla: number; // sobre este monto aporta 10 %
  capital: number; // lo que pone para abrir el negocio
  mesesSinIngreso: number; // al empezar
}

export interface Indexado {
  indice: Indice;
  rentUSD: number; // nominal anual, en dólares, con dividendos
  depreciacion: number; // subida anual del dólar frente al sol
  comision: number;
  volatilidad: number;
  impuesto: number; // sobre la ganancia, al retirar
}

/** Periodo sin aportar: desde una edad, durante tantos años. */
export interface Laguna {
  edad: number;
  anios: number;
}

export interface Supuestos {
  // Carrera
  edadInicio: number;
  anioInicio: number; // fija el calendario legal del independiente
  etapas: Etapa[]; // la primera empieza siempre en edadInicio
  // Aportes
  aniosAporte: number | null; // null = hasta jubilarse
  lagunas: Laguna[];
  ahorroExtra: number; // % adicional del ingreso
  destinoExtra: "afp" | "indexado";
  saldoInicial: number;
  aniosAportadosPrevios: number;
  // Tasas
  fondo: EstrategiaFondo;
  rentNominal: Record<Fondo, number>; // tasa de interés (sin descontar inflación)
  tipoTasa: TipoTasa;
  volatilidad: Record<Fondo, number>;
  inflacion: number;
  metodoReal: MetodoReal;
  comision: number; // anual sobre saldo
  // Jubilación
  edadJubilacion: number;
  modalidad: Modalidad;
  edadMuerte: number;
  rentRetiroProgramado: number; // real anual del fondo en jubilación
  tasaRentaVitalicia: number; // real anual (tasa de venta)
  pensionMinima: number;
  // Evaluación
  tasaDescuento: number; // real anual para el VAN
  indexado: Indexado;
}

/** Calendario legal del aporte de independientes (DS 189-2025-EF, art. 28.1). */
export function tasaIndependiente(anio: number): number {
  if (anio < 2028) return 0;
  if (anio <= 2029) return 0.02;
  if (anio <= 2031) return 0.03;
  if (anio <= 2033) return 0.04;
  return 0.05;
}

export const TASA_PLANILLA = 0.1; // TUO Ley SPP, art. 30
export const APORTES_PENSION_MINIMA = 240; // DS 189-2025-EF, art. 57

/** Valores de partida de cada índice: menores que su histórico, igual que las tasas de la AFP. */
export const INDICES: Record<Exclude<Indice, "propio">, Indexado> = {
  global: { indice: "global", rentUSD: 0.07, depreciacion: 0.001, comision: 0.0006, volatilidad: 0.15, impuesto: 0.08 },
  sp500: { indice: "sp500", rentUSD: 0.08, depreciacion: 0.001, comision: 0.0003, volatilidad: 0.16, impuesto: 0.08 },
};

export const etapa = (e: Partial<Etapa>): Etapa => ({
  edad: 25,
  tipo: "dependiente",
  ingreso: 2500,
  aumento: { pct: 0, cadaAnios: 1 },
  pago: "sueldo",
  sueldoPlanilla: Math.min(e.ingreso ?? 2500, 2500),
  capital: 0,
  mesesSinIngreso: 0,
  ...e,
});

export const DEFAULTS: Supuestos = {
  edadInicio: 25,
  anioInicio: 2027,
  etapas: [etapa({ edad: 25, ingreso: 2500, aumento: { pct: 0.05, cadaAnios: 4 } }), etapa({ edad: 35, ingreso: 4000, aumento: { pct: 0.05, cadaAnios: 4 } })],
  aniosAporte: null,
  lagunas: [{ edad: 40, anios: 2 }],
  ahorroExtra: 0,
  destinoExtra: "afp",
  saldoInicial: 0,
  aniosAportadosPrevios: 0,
  fondo: 2,
  rentNominal: { 1: 0.055, 2: 0.07, 3: 0.08 },
  tipoTasa: "efectiva",
  volatilidad: { 1: 0.05, 2: 0.09, 3: 0.15 },
  inflacion: 0.02,
  metodoReal: "simple",
  comision: 0.0068,
  edadJubilacion: 65,
  modalidad: "retiro-programado",
  edadMuerte: 87,
  rentRetiroProgramado: 0.03,
  tasaRentaVitalicia: 0.03,
  pensionMinima: 600,
  tasaDescuento: 0.03,
  indexado: INDICES.global,
};

/** Límites de cada campo numérico: los usan los controles y `normalizar`. */
export const LIMITES = {
  edadInicio: [18, 64],
  anioInicio: [2025, 2060],
  ingreso: [0, 200000],
  capital: [0, 10000000],
  mesesSinIngreso: [0, 60],
  aumentoPct: [0, 0.5],
  aumentoCada: [1, 20],
  ahorroExtra: [0, 0.5],
  saldoInicial: [0, 10000000],
  aniosAportadosPrevios: [0, 50],
  tasa: [0, 0.2],
  inflacion: [0, 0.15],
  comision: [0, 0.03],
  depreciacion: [-0.05, 0.1],
  volatilidad: [0, 0.6],
  impuesto: [0, 0.3],
  edadJubilacion: [50, 75],
  edadMuerte: [51, 110],
  tasaJubilacion: [0, 0.1],
  tasaEvaluacion: [0, 0.2],
} as const satisfies Record<string, readonly [number, number]>;

const acotar = (v: unknown, [a, b]: readonly [number, number], defecto: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : defecto;
const entero = (v: unknown, l: readonly [number, number], d: number) => Math.round(acotar(v, l, d));
const una = <T,>(v: unknown, opciones: readonly T[], d: T): T => (opciones.includes(v as T) ? (v as T) : d);

/** Forma que tenían los datos guardados antes de las etapas: un solo tipo de afiliado y una lista de ascensos. */
interface Anterior {
  tipoAfiliado?: TipoTrabajo;
  ingresoInicial?: number;
  aumento?: Etapa["aumento"];
  ascensos?: { edad: number; monto: number }[];
  voluntario?: number;
}

function etapasDe(x: Partial<Supuestos> & Anterior, edadInicio: number): Partial<Etapa>[] {
  const validas = (v: unknown) => (Array.isArray(v) ? v.filter((e) => e && typeof e === "object") : []);
  if (Array.isArray(x.etapas)) return validas(x.etapas);
  if (x.ingresoInicial === undefined) return [];
  const comun = { tipo: x.tipoAfiliado, aumento: x.aumento };
  return [{ ...comun, edad: edadInicio, ingreso: x.ingresoInicial }, ...validas(x.ascensos).filter((a) => a.edad > edadInicio).map((a) => ({ ...comun, edad: a.edad, ingreso: a.monto }))];
}

/** Devuelve supuestos completos y coherentes a partir de datos guardados, de un enlace o de un formulario. */
export function normalizar(x: Partial<Supuestos> & Anterior): Supuestos {
  const D = DEFAULTS;
  const L = LIMITES;
  const edadInicio = entero(x.edadInicio, L.edadInicio, D.edadInicio);
  const edadJubilacion = Math.max(edadInicio + 1, entero(x.edadJubilacion, L.edadJubilacion, D.edadJubilacion));
  const tasas = (o: unknown, d: Record<Fondo, number>, l: readonly [number, number]) => {
    const r = (o ?? {}) as Record<Fondo, number>;
    return { 1: acotar(r[1], l, d[1]), 2: acotar(r[2], l, d[2]), 3: acotar(r[3], l, d[3]) };
  };
  // Una etapa o laguna fuera del periodo no se borra: el motor la ignora y la interfaz lo avisa.
  const edadValida: [number, number] = [L.edadInicio[0], L.edadJubilacion[1]];
  const lista = <T,>(v: unknown, d: T[]): T[] => (Array.isArray(v) ? v.filter((e) => e && typeof e === "object").slice(0, 20) : d);
  const [primera = D.etapas[0], ...resto] = etapasDe(x, edadInicio)
    .slice(0, 12)
    .map((e): Etapa => {
      const b = D.etapas[0];
      const ingreso = acotar(e.ingreso, L.ingreso, b.ingreso);
      return {
        edad: entero(e.edad, edadValida, edadInicio),
        tipo: una(e.tipo, ["dependiente", "independiente", "empresario"], b.tipo),
        ingreso,
        aumento: { pct: acotar(e.aumento?.pct, L.aumentoPct, 0), cadaAnios: entero(e.aumento?.cadaAnios, L.aumentoCada, 1) },
        pago: una(e.pago, ["sueldo", "honorarios", "dividendos"], b.pago),
        sueldoPlanilla: acotar(e.sueldoPlanilla, L.ingreso, Math.min(ingreso, b.sueldoPlanilla)),
        capital: acotar(e.capital, L.capital, 0),
        mesesSinIngreso: entero(e.mesesSinIngreso, L.mesesSinIngreso, 0),
      };
    });
  // La primera marca el inicio y queda fija; si se ordenara, al subir la edad de inicio cambiaría de lugar.
  const etapas = [{ ...primera, edad: edadInicio }, ...resto.sort((a, b) => a.edad - b.edad)];
  const ix = (x.indexado ?? {}) as Partial<Indexado>;
  const ixBase = INDICES[ix.indice === "sp500" ? "sp500" : "global"];
  return {
    edadInicio,
    anioInicio: entero(x.anioInicio, L.anioInicio, D.anioInicio),
    etapas,
    aniosAporte: typeof x.aniosAporte === "number" ? entero(x.aniosAporte, [0, 60], 0) : null,
    lagunas: lista<Laguna>(x.lagunas, D.lagunas).map((l) => ({ edad: entero(l.edad, edadValida, edadInicio), anios: entero(l.anios, [1, 50], 1) })),
    ahorroExtra: acotar(x.ahorroExtra ?? x.voluntario, L.ahorroExtra, D.ahorroExtra),
    destinoExtra: una(x.destinoExtra, ["afp", "indexado"], D.destinoExtra),
    saldoInicial: acotar(x.saldoInicial, L.saldoInicial, D.saldoInicial),
    aniosAportadosPrevios: entero(x.aniosAportadosPrevios, L.aniosAportadosPrevios, D.aniosAportadosPrevios),
    fondo: una<EstrategiaFondo>(x.fondo, [1, 2, 3, "ciclo"], D.fondo),
    rentNominal: tasas(x.rentNominal, D.rentNominal, L.tasa),
    tipoTasa: una(x.tipoTasa, ["efectiva", "nominal"], D.tipoTasa),
    volatilidad: tasas(x.volatilidad, D.volatilidad, L.volatilidad),
    inflacion: acotar(x.inflacion, L.inflacion, D.inflacion),
    metodoReal: una(x.metodoReal, ["simple", "fisher"], D.metodoReal),
    comision: acotar(x.comision, L.comision, D.comision),
    edadJubilacion,
    modalidad: una(x.modalidad, ["retiro-programado", "renta-vitalicia", "retiro-95"], D.modalidad),
    edadMuerte: Math.max(edadJubilacion + 1, entero(x.edadMuerte, L.edadMuerte, D.edadMuerte)),
    rentRetiroProgramado: acotar(x.rentRetiroProgramado, L.tasaJubilacion, D.rentRetiroProgramado),
    tasaRentaVitalicia: acotar(x.tasaRentaVitalicia, L.tasaJubilacion, D.tasaRentaVitalicia),
    pensionMinima: acotar(x.pensionMinima, [0, 10000], D.pensionMinima),
    tasaDescuento: acotar(x.tasaDescuento, L.tasaEvaluacion, D.tasaDescuento),
    indexado: {
      indice: una(ix.indice, ["global", "sp500", "propio"], "global"),
      rentUSD: acotar(ix.rentUSD, L.tasa, ixBase.rentUSD),
      depreciacion: acotar(ix.depreciacion, L.depreciacion, ixBase.depreciacion),
      comision: acotar(ix.comision, L.comision, ixBase.comision),
      volatilidad: acotar(ix.volatilidad, L.volatilidad, ixBase.volatilidad),
      impuesto: acotar(ix.impuesto, L.impuesto, ixBase.impuesto),
    },
  };
}

export interface Fuente {
  texto: string;
  url?: string;
  tipo: "norma" | "dato" | "supuesto";
}

export const FUENTES: Record<string, Fuente> = {
  aporteIndependiente: {
    texto: "DS 189-2025-EF, art. 28.1: 2 % (2028–29), 3 % (2030–31), 4 % (2032–33), 5 % desde 2034, sobre rentas de 4.ª categoría.",
    url: "https://busquedas.elperuano.pe/dispositivo/NL/2435408-1",
    tipo: "norma",
  },
  inicio2028: {
    texto: "DS 189-2025-EF, art. 20.1: afiliación obligatoria de independientes desde el 1-ene-2028.",
    url: "https://busquedas.elperuano.pe/dispositivo/NL/2435408-1",
    tipo: "norma",
  },
  planilla: { texto: "TUO de la Ley del SPP (DS 054-97-EF), art. 30: 10 % de la remuneración.", tipo: "norma" },
  comision: {
    texto: "Profuturo, ganadora de la licitación SBS (jun-2025 a may-2027): 0.68 % anual sobre saldo. Rango del mercado: 0.68 %–1.25 %.",
    url: "https://www.sbs.gob.pe/Noticia/DetalleNoticia?IdNoticia=4042",
    tipo: "dato",
  },
  prima: { texto: "Prima de seguro de invalidez y sobrevivencia: 1.37 % (SBS). Es un costo; no va al fondo.", tipo: "dato" },
  rentabilidad: {
    texto: "Fondo 2: 10.36 % nominal histórico en 32 años (SBS, ago-2025). Se usa un supuesto prudente: F1 5.5 %, F2 7 %, F3 8 %.",
    url: "https://www.congreso.gob.pe/Docs/comisiones2025/economia/files/ppt_sbs-17-09-2025.pdf",
    tipo: "supuesto",
  },
  volatilidad: {
    texto: "Volatilidad anual estimada a partir de los rendimientos anuales reportados por la SBS (por ejemplo, F2 2024: 4.5 %; F3 feb-25 a feb-26: 41.5 %).",
    tipo: "supuesto",
  },
  inflacion: { texto: "Meta de inflación del BCRP: 2 % (rango 1 %–3 %).", url: "https://www.bcrp.gob.pe", tipo: "dato" },
  pensionMinima: {
    texto: "DS 189-2025-EF, arts. 57 y 63: con 240 aportes, la pensión mínima es igual a la del SNP (S/ 600). Se pierde si se usa el retiro del 95.5 %.",
    url: "https://busquedas.elperuano.pe/dispositivo/NL/2435408-1",
    tipo: "norma",
  },
  retiro95: {
    texto: "Ley 32445 (20-set-2025): al jubilarse se puede retirar hasta el 95.5 % del fondo; el 4.5 % va a EsSalud; se pierde la garantía estatal.",
    url: "https://www.leyes.congreso.gob.pe/Documentos/2021_2026/ADLP/Texto_Consolidado/32445-TXM.pdf",
    tipo: "norma",
  },
  mortalidad: {
    texto: "Mortalidad de Gompertz calibrada a la esperanza de vida de 87.5 años a los 65 (tablas SBS SPP-2017, Res. SBS 886-2018).",
    tipo: "supuesto",
  },
  rentaVitalicia: { texto: "Tasa de venta de la renta vitalicia: 3 % real (supuesto; la SBS publica las tasas en 'Variables SPP').", tipo: "supuesto" },
  ingresos: { texto: "Ingresos, aumentos y etapas de las plantillas: valores ilustrativos, editables.", tipo: "supuesto" },
  dividendos: { texto: "Los dividendos no son rentas de trabajo (4.ª o 5.ª categoría): no generan aporte obligatorio.", tipo: "norma" },
  indiceGlobal: {
    texto: "MSCI ACWI, acciones de 47 países: 7.16 % anual en dólares desde dic-2000 y volatilidad de 14.8 % en 10 años (ficha al 30-nov-2026). Se usa 7 %.",
    url: "https://www.msci.com/documents/10199/255599/msci-acwi-net.pdf",
    tipo: "supuesto",
  },
  indiceSp500: {
    texto: "S&P 500 con dividendos: cerca de 10 % anual en dólares entre 1928 y 2025 (datos de A. Damodaran, NYU). Se usa 8 %, más prudente, igual que con la AFP. Volatilidad de 16 %: supuesto.",
    url: "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html",
    tipo: "supuesto",
  },
  comisionIndexado: {
    texto: "Comisión anual de los ETF de Vanguard: 0.06 % el mundial (VT) y 0.03 % el S&P 500 (VOO). No incluye lo que cobra el bróker ni el cambio de moneda.",
    url: "https://investor.vanguard.com/etf/profile/performance/vt/cumulative-returns",
    tipo: "dato",
  },
  depreciacion: {
    texto: "El dólar promedio pasó de S/ 3.49 en 2000 a S/ 3.57 en 2025 (BCRP): sube cerca de 0.1 % al año. En periodos cortos varía mucho más.",
    url: "https://estadisticas.bcrp.gob.pe/estadisticas/series/anuales/tipo-de-cambio-de-las-principales-monedas-promedio-del-periodo-sol-um-a",
    tipo: "dato",
  },
  impuestoIndexado: {
    texto: "La ganancia por vender valores del extranjero suele tributar en la escala de 8 % a 30 % (Ley del Impuesto a la Renta, art. 53). Se usa 8 %, el primer tramo, suponiendo que retira poco a poco. Si retira todo junto, puede ser mayor.",
    url: "https://www.sunat.gob.pe/legislacion/renta/ley/capvii.pdf",
    tipo: "supuesto",
  },
  descuento: { texto: "Tasa de descuento real para el VAN: 3 % (costo de oportunidad conservador, supuesto).", tipo: "supuesto" },
};
