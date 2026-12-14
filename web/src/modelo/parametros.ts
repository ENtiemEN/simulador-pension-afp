/**
 * Supuestos del simulador. Todos los montos están en soles de 2027 (reales).
 * Cada valor lleva su fuente en FUENTES (se muestra en la web y en el informe).
 */

export type Fondo = 1 | 2 | 3;
export type EstrategiaFondo = Fondo | "ciclo";
export type ModoEmpresario = "honorarios" | "sueldo" | "dividendos";
export type Modalidad = "retiro-programado" | "renta-vitalicia" | "retiro-95";

/** Ingreso mensual real a partir de un año (escalonado). */
export interface Etapa {
  desde: number;
  monto: number;
}

/** Años sin ingresos (sin clientes / informalidad). Inclusivo. */
export interface Laguna {
  desde: number;
  hasta: number;
}

export interface Supuestos {
  // Perfil
  anioNacimiento: number; // fracción de año: 13-jun-2003 ≈ 2003.45
  anioInicio: number; // primer año simulado
  // Ingresos y vida laboral
  etapas: Etapa[];
  lagunas: Laguna[];
  edadEmpresario: number | null; // null = nunca
  modoEmpresario: ModoEmpresario;
  sueldoEmpresario: number; // sueldo en planilla que se asigna (S/ 2027)
  // Aportes
  aporte2027: number; // % voluntario en 2027 (la obligación empieza en 2028)
  voluntario: number; // % adicional del ingreso, desde 2028
  // AFP y fondo
  comision: number; // anual sobre saldo
  fondo: EstrategiaFondo;
  rentNominal: Record<Fondo, number>;
  volatilidad: Record<Fondo, number>;
  inflacion: number;
  // Jubilación
  edadJubilacion: number;
  modalidad: Modalidad;
  edadMuerte: number;
  rentRetiroProgramado: number; // real anual del fondo en jubilación
  tasaRentaVitalicia: number; // real anual (tasa de venta)
  pensionMinima: number;
  // Evaluación
  tasaDescuento: number; // real anual para el VAN
  rentBenchmark: number; // real anual alternativa (invertir por cuenta propia)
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
export const PRIMA_SEGURO = 0.0137; // SBS
export const APORTES_PENSION_MINIMA = 240; // DS 189-2025-EF, art. 57

export const DEFAULTS: Supuestos = {
  anioNacimiento: 2003 + 163 / 365,
  anioInicio: 2027,
  etapas: [
    { desde: 2027, monto: 3000 },
    { desde: 2028, monto: 6000 },
    { desde: 2029, monto: 8000 },
    { desde: 2032, monto: 12000 },
    { desde: 2036, monto: 16000 },
  ],
  lagunas: [],
  edadEmpresario: null,
  modoEmpresario: "sueldo",
  sueldoEmpresario: 10000,
  aporte2027: 0,
  voluntario: 0,
  comision: 0.0068,
  fondo: 2,
  rentNominal: { 1: 0.055, 2: 0.07, 3: 0.08 },
  volatilidad: { 1: 0.05, 2: 0.09, 3: 0.15 },
  inflacion: 0.02,
  edadJubilacion: 65,
  modalidad: "retiro-programado",
  edadMuerte: 87,
  rentRetiroProgramado: 0.03,
  tasaRentaVitalicia: 0.03,
  pensionMinima: 600,
  tasaDescuento: 0.03,
  rentBenchmark: 0.05,
};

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
  dividendos: {
    texto: "Los dividendos no son rentas de 4.ª ni de 5.ª categoría: no generan aporte obligatorio.",
    tipo: "norma",
  },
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
  ingresos: { texto: "Trayectoria de un ingeniero de software independiente muy hábil en Perú (supuesto propio, editable).", tipo: "supuesto" },
  benchmark: { texto: "Alternativa: invertir los mismos aportes en un fondo indexado global, con 5 % real anual (supuesto).", tipo: "supuesto" },
  descuento: { texto: "Tasa de descuento real para el VAN: 3 % (costo de oportunidad conservador, supuesto).", tipo: "supuesto" },
};
