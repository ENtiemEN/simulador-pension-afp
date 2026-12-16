/**
 * Motor de simulación. Todo en soles de hoy (reales), por edades enteras.
 *
 * Acumulación (mensual):  S_m = S_{m-1}·(1 + r_m) + A_m
 *   i   = tasa efectiva anual (si se ingresa nominal: (1 + j/12)^12 − 1)
 *   r   = i − π  (simple)   o   (1 + i)/(1 + π) − 1  (Fisher)
 *   r_m = [(1 + r)(1 − c)]^{1/12} − 1
 *   A_m = aporte obligatorio según la etapa + ahorro extra (si va a la AFP)
 * Jubilación (anual), según la modalidad:
 *   retiro programado: P_t = S_t / ä_x(i_RP), recalculado cada año
 *   renta vitalicia:   P   = F / ä_x(i_RV), constante de por vida
 *   retiro 95.5 %:     0.955·F en un solo pago
 */
import { APORTES_PENSION_MINIMA, EstrategiaFondo, Etapa, Fondo, PagoEmpresario, Supuestos, TASA_PLANILLA, TipoTrabajo, tasaIndependiente } from "./parametros";
import { cuotaAnualidad, netaDeComision, nominalAEfectiva, tasaReal, tir, van } from "./finanzas";
import { anualidadVitalicia } from "./mortalidad";

/**
 * aporta · laguna · completo (ya cumplió sus años de aporte)
 * sin-obligacion (dividendos, o independiente antes de 2028) · sin-ingreso (negocio recién abierto)
 */
export type Estado = "aporta" | "laguna" | "completo" | "sin-obligacion" | "sin-ingreso";

/** Tasa efectiva anual de un año dado (para Monte Carlo). Por defecto, la ingresada. */
export type GeneradorRetornos = (edad: number, fondo: Fondo) => number;

export interface AnioLaboral {
  anio: number;
  edad: number;
  estado: Estado;
  tipo: TipoTrabajo;
  pago: PagoEmpresario | null; // solo si es empresario
  ingreso: number; // mensual (0 si ese año no tiene)
  meses: number; // meses del año con ingreso
  obligatorio: number; // aporte de cada mes
  extra: number; // ahorro extra de cada mes, a la AFP o al fondo indexado
}

export interface FilaAnual extends AnioLaboral {
  fondo: Fondo;
  aporteObligatorio: number; // anual
  aporteVoluntario: number;
  rentabilidad: number;
  saldo: number; // fin de año, en soles de hoy
  saldoNominal: number; // el mismo saldo en soles de ese año
}

export interface FilaJubilacion {
  anio: number;
  edad: number;
  pensionMensual: number;
  saldo: number;
}

export interface Resultado {
  filas: FilaAnual[];
  jubilacion: FilaJubilacion[];
  fondoJubilacion: number;
  fondoJubilacionNominal: number;
  totalAportado: number;
  totalAportadoObligatorio: number;
  mesesAporte: number; // incluye los años ya aportados
  anios: { horizonte: number; aporta: number; laguna: number; sinAporte: number };
  tasas: Tasas;
  accedePensionMinima: boolean;
  usaPensionMinima: boolean; // algún año se completa hasta la mínima
  pensionPropia: number; // primera pensión mensual solo con el fondo, sin la mínima
  pensionAnual: number;
  pensionMensual: number; // primera pensión (o equivalente mensual para el 95.5 %)
  pagoUnico: number; // solo retiro 95.5 %
  totalCobrado: number; // hasta la edad de muerte
  herencia: number; // saldo que queda al morir
  ultimoIngreso: number;
  tasaReemplazo: number;
  anioJubilacion: number;
  evaluacion: Evaluacion;
}

/** Cadena de tasas del fondo: ingresada → efectiva → real → neta de comisión. */
export interface Tasas {
  ingresada: number;
  efectiva: number;
  real: number;
  neta: number;
}

export interface Evaluacion {
  flujos: { anio: number; flujo: number }[];
  van: number;
  tir: number | null;
  edadRecuperacion: number | null;
}

export function fondoSegunEdad(estrategia: EstrategiaFondo, edad: number): Fondo {
  if (estrategia !== "ciclo") return estrategia;
  if (edad < 45) return 3;
  if (edad < 60) return 2;
  return 1;
}

export const efectivaDe = (s: Supuestos, f: Fondo) => (s.tipoTasa === "nominal" ? nominalAEfectiva(s.rentNominal[f]) : s.rentNominal[f]);

export function tasasDe(s: Supuestos, f: Fondo = fondoSegunEdad(s.fondo, s.edadInicio)): Tasas {
  const efectiva = efectivaDe(s, f);
  const real = tasaReal(efectiva, s.inflacion, s.metodoReal);
  return { ingresada: s.rentNominal[f], efectiva, real, neta: netaDeComision(real, s.comision) };
}

/** Etapa vigente a una edad. La primera cubre desde el inicio; las que empiezan antes de él no cuentan. */
export function etapaALaEdad(s: Supuestos, edad: number): Etapa {
  let actual = s.etapas[0];
  for (const e of s.etapas.slice(1)) if (e.edad > s.edadInicio && edad >= e.edad) actual = e;
  return actual;
}

const inicioDe = (s: Supuestos, e: Etapa) => (e === s.etapas[0] ? s.edadInicio : e.edad);

/** Ingreso mensual a una edad: el de la etapa más sus aumentos periódicos. */
export function ingresoALaEdad(s: Supuestos, edad: number): number {
  const e = etapaALaEdad(s, edad);
  return e.ingreso * Math.pow(1 + e.aumento.pct, Math.floor((edad - inicioDe(s, e)) / e.aumento.cadaAnios));
}

/** Aporte obligatorio de un mes según cómo trabaja. */
export function aporteObligatorio(e: Etapa, ingreso: number, anio: number): number {
  if (e.tipo === "dependiente") return TASA_PLANILLA * ingreso;
  if (e.tipo === "independiente" || e.pago === "honorarios") return tasaIndependiente(anio) * ingreso;
  return e.pago === "sueldo" ? TASA_PLANILLA * Math.min(e.sueldoPlanilla, ingreso) : 0;
}

const enLaguna = (s: Supuestos, edad: number) => s.lagunas.some((l) => edad >= l.edad && edad < l.edad + l.anios);

/** Qué pasa cada año entre la edad de inicio y la jubilación. */
export function planLaboral(s: Supuestos): AnioLaboral[] {
  const limite = s.aniosAporte ?? Infinity;
  let aportados = 0;
  return Array.from({ length: s.edadJubilacion - s.edadInicio }, (_, t) => {
    const edad = s.edadInicio + t;
    const anio = s.anioInicio + t;
    const e = etapaALaEdad(s, edad);
    const negocio = e.tipo === "empresario";
    const nada = { anio, edad, tipo: e.tipo, pago: negocio ? e.pago : null, ingreso: 0, meses: 0, obligatorio: 0, extra: 0 };
    if (enLaguna(s, edad)) return { ...nada, estado: "laguna" as const };
    const espera = negocio ? e.mesesSinIngreso - 12 * (edad - inicioDe(s, e)) : 0;
    const meses = 12 - Math.min(12, Math.max(0, espera));
    if (meses === 0) return { ...nada, estado: "sin-ingreso" as const };
    const ingreso = ingresoALaEdad(s, edad);
    if (aportados >= limite) return { ...nada, ingreso, meses, estado: "completo" as const };
    const obligatorio = aporteObligatorio(e, ingreso, anio);
    const extra = s.ahorroExtra * ingreso;
    // El año cuenta aunque el extra vaya al fondo indexado: así los dos destinos se comparan con los mismos años.
    if (obligatorio + extra > 0) aportados++;
    const aporta = obligatorio + (s.destinoExtra === "afp" ? extra : 0) > 0;
    return { ...nada, ingreso, meses, obligatorio, extra, estado: aporta ? ("aporta" as const) : ("sin-obligacion" as const) };
  });
}

/** Años en los que se puede aportar con las lagunas actuales: tope del campo «años de aporte». */
export const maxAniosAporte = (s: Supuestos) => planLaboral({ ...s, aniosAporte: null }).filter((p) => p.obligatorio + p.extra > 0).length;

export function simular(s: Supuestos, retornos: GeneradorRetornos = (_e, f) => efectivaDe(s, f)): Resultado {
  const plan = planLaboral(s);
  const horizonte = plan.length;
  const anioJubilacion = s.anioInicio + horizonte;
  const filas: FilaAnual[] = [];
  let saldo = s.saldoInicial;
  let mesesAporte = 12 * s.aniosAportadosPrevios;
  let totalAportado = 0;
  let totalObl = 0;
  const flujosPorAnio = new Map<number, number>();
  const sumar = (anio: number, v: number) => flujosPorAnio.set(anio, (flujosPorAnio.get(anio) ?? 0) + v);
  if (s.saldoInicial > 0) sumar(s.anioInicio, -s.saldoInicial);

  plan.forEach((p, t) => {
    const fondo = fondoSegunEdad(s.fondo, p.edad);
    const real = Math.max(-0.99, tasaReal(retornos(p.edad, fondo), s.inflacion, s.metodoReal));
    const rm = Math.pow(1 + netaDeComision(real, s.comision), 1 / 12) - 1;
    const obl = p.obligatorio;
    const vol = s.destinoExtra === "afp" ? p.extra : 0;
    let rentabilidad = 0;
    for (let m = 0; m < 12; m++) {
      const ganancia = saldo * rm;
      rentabilidad += ganancia;
      saldo += ganancia + (m >= 12 - p.meses ? obl + vol : 0); // los meses sin ingreso son los primeros
    }
    if (obl + vol > 0) mesesAporte += p.meses;
    totalAportado += p.meses * (obl + vol);
    totalObl += p.meses * obl;
    sumar(p.anio, -p.meses * (obl + vol));
    filas.push({ ...p, fondo, aporteObligatorio: p.meses * obl, aporteVoluntario: p.meses * vol, rentabilidad, saldo, saldoNominal: saldo * Math.pow(1 + s.inflacion, t + 1) });
  });

  // ---- Jubilación ----
  const F = saldo;
  const accedePensionMinima = mesesAporte >= APORTES_PENSION_MINIMA;
  const anios = Math.max(0, Math.round(s.edadMuerte - s.edadJubilacion));
  const jubilacion: FilaJubilacion[] = [];
  let totalCobrado = 0;
  let herencia = 0;
  let pagoUnico = 0;
  let pensionInicial = 0;
  let pensionPropia = 0;
  let usaPensionMinima = false;

  if (s.modalidad === "retiro-95") {
    pagoUnico = 0.955 * F;
    totalCobrado = pagoUnico;
    pensionInicial = cuotaAnualidad(pagoUnico, s.rentRetiroProgramado, anios) / 12;
    pensionPropia = pensionInicial;
    sumar(anioJubilacion, pagoUnico);
    for (let t = 0; t < anios; t++) jubilacion.push({ anio: anioJubilacion + t, edad: s.edadJubilacion + t, pensionMensual: pensionInicial, saldo: 0 });
  } else {
    let saldoJ = F;
    const pRV = F / anualidadVitalicia(s.edadJubilacion, s.tasaRentaVitalicia) / 12;
    for (let t = 0; t < anios; t++) {
      const edad = s.edadJubilacion + t;
      let p =
        s.modalidad === "renta-vitalicia"
          ? pRV
          : saldoJ / anualidadVitalicia(edad, s.rentRetiroProgramado) / 12;
      if (s.modalidad === "retiro-programado") saldoJ = Math.max(0, (saldoJ - 12 * p) * (1 + s.rentRetiroProgramado));
      if (t === 0) pensionPropia = p;
      if (accedePensionMinima && p < s.pensionMinima) {
        p = s.pensionMinima;
        usaPensionMinima = true;
      }
      if (t === 0) pensionInicial = p;
      totalCobrado += 12 * p;
      sumar(anioJubilacion + t, 12 * p);
      jubilacion.push({ anio: anioJubilacion + t, edad, pensionMensual: p, saldo: s.modalidad === "renta-vitalicia" ? 0 : saldoJ });
    }
    herencia = s.modalidad === "retiro-programado" ? saldoJ : 0;
    if (herencia > 0) sumar(anioJubilacion + anios, herencia);
  }

  // ---- Evaluación como proyecto ----
  const ultimo = Math.max(...flujosPorAnio.keys());
  const flujos: { anio: number; flujo: number }[] = [];
  for (let a = s.anioInicio; a <= ultimo; a++) flujos.push({ anio: a, flujo: flujosPorAnio.get(a) ?? 0 });
  const serie = flujos.map((f) => f.flujo);
  let acum = 0;
  let edadRecuperacion: number | null = null;
  for (const f of flujos) {
    acum += f.flujo;
    if (edadRecuperacion === null && f.anio >= anioJubilacion && acum >= 0) edadRecuperacion = s.edadInicio + f.anio - s.anioInicio;
  }
  const ultimoIngreso = filas.findLast((f) => f.ingreso > 0)?.ingreso ?? 0;
  return {
    filas,
    jubilacion,
    fondoJubilacion: F,
    fondoJubilacionNominal: F * Math.pow(1 + s.inflacion, horizonte),
    totalAportado,
    totalAportadoObligatorio: totalObl,
    mesesAporte,
    anios: {
      horizonte,
      aporta: filas.filter((f) => f.estado === "aporta").length,
      laguna: filas.filter((f) => f.estado === "laguna").length,
      sinAporte: filas.filter((f) => f.estado !== "aporta" && f.estado !== "laguna").length,
    },
    tasas: tasasDe(s),
    accedePensionMinima,
    usaPensionMinima,
    pensionPropia,
    pensionAnual: 12 * pensionInicial,
    pensionMensual: pensionInicial,
    pagoUnico,
    totalCobrado,
    herencia,
    ultimoIngreso,
    tasaReemplazo: ultimoIngreso > 0 ? pensionInicial / ultimoIngreso : 0,
    anioJubilacion,
    evaluacion: {
      flujos,
      van: van(serie, s.tasaDescuento),
      tir: tir(serie),
      edadRecuperacion,
    },
  };
}
