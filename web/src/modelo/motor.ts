/**
 * Motor de simulación. Todo en soles de 2027 (reales).
 *
 * Acumulación (mensual):  S_m = S_{m-1}·(1 + r_m) + A_m
 *   r_m = [(1 + r_nom)(1 − c) / (1 + π)]^{1/12} − 1
 *   A_m = tasa_obligatoria(año, régimen)·base + voluntario·ingreso
 * Jubilación (anual), según la modalidad:
 *   retiro programado: P_t = S_t / ä_x(i_RP), recalculado cada año
 *   renta vitalicia:   P   = F / ä_65(i_RV), constante de por vida
 *   retiro 95.5 %:     0.955·F en un solo pago
 */
import {
  APORTES_PENSION_MINIMA,
  PRIMA_SEGURO,
  EstrategiaFondo,
  Fondo,
  Supuestos,
  TASA_PLANILLA,
  tasaIndependiente,
} from "./parametros";
import { cuotaAnualidad, rentRealNeta, tir, van } from "./finanzas";
import { anualidadVitalicia } from "./mortalidad";

export type Regimen = "independiente" | "empresario-sueldo" | "empresario-dividendos" | "empresario-honorarios" | "sin-ingreso";

/** Rentabilidad nominal de un año dado (para Monte Carlo). Por defecto, la esperada. */
export type GeneradorRetornos = (anio: number, fondo: Fondo) => number;

export interface FilaAnual {
  anio: number;
  edad: number;
  ingreso: number; // mensual promedio del año
  regimen: Regimen;
  fondo: Fondo;
  aporteObligatorio: number; // anual
  aporteVoluntario: number;
  costoComisionPrima: number; // prima de seguro (estimada) + comisión cobrada en el año
  rentabilidad: number;
  saldo: number; // fin de año, real
  saldoNominal: number;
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
  mesesAporte: number;
  accedePensionMinima: boolean;
  usaPensionMinima: boolean;
  pensionMensual: number; // primera pensión (o equivalente mensual para el 95.5 %)
  pagoUnico: number; // solo retiro 95.5 %
  totalCobrado: number; // hasta la edad de muerte
  herencia: number; // saldo que queda al morir
  ultimoIngreso: number;
  tasaReemplazo: number;
  anioJubilacion: number;
  evaluacion: Evaluacion;
}

export interface Evaluacion {
  flujos: { anio: number; flujo: number }[];
  van: number;
  tir: number | null;
  edadRecuperacion: number | null;
  benchmarkFondo: number;
  benchmarkPension: number;
  benchmarkVan: number;
}

export function fondoSegunEdad(estrategia: EstrategiaFondo, edad: number): Fondo {
  if (estrategia !== "ciclo") return estrategia;
  if (edad < 45) return 3;
  if (edad < 60) return 2;
  return 1;
}

export function ingresoDelAnio(s: Supuestos, anio: number): number {
  if (s.lagunas.some((l) => anio >= l.desde && anio <= l.hasta)) return 0;
  let monto = 0;
  for (const e of [...s.etapas].sort((a, b) => a.desde - b.desde)) if (anio >= e.desde) monto = e.monto;
  return monto;
}

export function regimenDelAnio(s: Supuestos, anio: number, edad: number): Regimen {
  if (ingresoDelAnio(s, anio) === 0) return "sin-ingreso";
  if (s.edadEmpresario !== null && edad >= s.edadEmpresario) return `empresario-${s.modoEmpresario}` as Regimen;
  return "independiente";
}

function aporteObligatorioMensual(s: Supuestos, regimen: Regimen, anio: number, ingreso: number): number {
  switch (regimen) {
    case "independiente":
    case "empresario-honorarios":
      return tasaIndependiente(anio) * ingreso;
    case "empresario-sueldo":
      return TASA_PLANILLA * Math.min(s.sueldoEmpresario, ingreso);
    default:
      return 0;
  }
}

const esperado: (s: Supuestos) => GeneradorRetornos = (s) => (_a, f) => s.rentNominal[f];

export function simular(s: Supuestos, retornos: GeneradorRetornos = esperado(s)): Resultado {
  const mesesTotales = Math.round((s.anioNacimiento + s.edadJubilacion - s.anioInicio) * 12);
  const anioJubilacion = s.anioInicio + Math.floor(mesesTotales / 12);
  const filas: FilaAnual[] = [];
  let saldo = 0;
  let mesesAporte = 0;
  let totalAportado = 0;
  let totalObl = 0;
  const flujosPorAnio = new Map<number, number>();
  const sumar = (anio: number, v: number) => flujosPorAnio.set(anio, (flujosPorAnio.get(anio) ?? 0) + v);
  let saldoBench = 0;

  const factorComision = 1 - Math.pow(1 - s.comision, 1 / 12);
  const factorBench = Math.pow(1 + s.rentBenchmark, 1 / 12);
  const cacheR = new Map<string, number>();
  let anioCache = -1;
  let ingreso = 0;
  for (let m = 0; m < mesesTotales; m++) {
    const anio = s.anioInicio + Math.floor(m / 12);
    const edad = anio + (m % 12) / 12 - s.anioNacimiento;
    if (anio !== anioCache) {
      anioCache = anio;
      ingreso = ingresoDelAnio(s, anio);
    }
    const regimen: Regimen =
      ingreso === 0 ? "sin-ingreso" : s.edadEmpresario !== null && edad >= s.edadEmpresario ? (`empresario-${s.modoEmpresario}` as Regimen) : "independiente";
    const fondo = fondoSegunEdad(s.fondo, edad);
    const clave = anio * 10 + fondo;
    let rm = cacheR.get(String(clave));
    if (rm === undefined) {
      rm = Math.pow(1 + rentRealNeta(retornos(anio, fondo), s.comision, s.inflacion), 1 / 12) - 1;
      cacheR.set(String(clave), rm);
    }
    const comisionMes = saldo * factorComision;

    const obl = aporteObligatorioMensual(s, regimen, anio, ingreso);
    const pctVol = anio < 2028 ? s.aporte2027 : s.voluntario;
    const vol = pctVol * ingreso;
    const ganancia = saldo * rm;
    saldo += ganancia + obl + vol;
    if (obl + vol > 0) mesesAporte++;
    totalAportado += obl + vol;
    totalObl += obl;
    sumar(anio, -(obl + vol));
    saldoBench = saldoBench * factorBench + obl + vol;

    let fila = filas[filas.length - 1];
    if (!fila || fila.anio !== anio) {
      fila = {
        anio, edad: Math.floor(anio + 0.5 - s.anioNacimiento), ingreso: 0, regimen, fondo,
        aporteObligatorio: 0, aporteVoluntario: 0, costoComisionPrima: 0, rentabilidad: 0, saldo: 0, saldoNominal: 0,
      };
      filas.push(fila);
    }
    fila.ingreso += ingreso / 12;
    fila.aporteObligatorio += obl;
    fila.aporteVoluntario += vol;
    fila.costoComisionPrima += comisionMes + (obl > 0 ? PRIMA_SEGURO * (regimen === "empresario-sueldo" ? Math.min(s.sueldoEmpresario, ingreso) : ingreso) : 0);
    fila.rentabilidad += ganancia;
    fila.saldo = saldo;
    fila.saldoNominal = saldo * Math.pow(1 + s.inflacion, (m + 1) / 12);
  }

  // ---- Jubilación ----
  const F = saldo;
  const accedePensionMinima = mesesAporte >= APORTES_PENSION_MINIMA;
  const anios = Math.max(0, Math.round(s.edadMuerte - s.edadJubilacion));
  const jubilacion: FilaJubilacion[] = [];
  let totalCobrado = 0;
  let herencia = 0;
  let pagoUnico = 0;
  let pensionInicial = 0;
  let usaPensionMinima = false;

  if (s.modalidad === "retiro-95") {
    pagoUnico = 0.955 * F;
    totalCobrado = pagoUnico;
    pensionInicial = cuotaAnualidad(pagoUnico, s.rentRetiroProgramado, anios) / 12;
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
    if (edadRecuperacion === null && f.anio >= anioJubilacion && acum >= 0) edadRecuperacion = Math.round(f.anio - s.anioNacimiento);
  }
  const benchmarkPension = cuotaAnualidad(saldoBench, s.rentBenchmark, anios) / 12;
  // Benchmark: mismos aportes; el fondo alternativo se consume en cuotas iguales hasta la edad de muerte.
  const flujosBenchAportes = flujos.map((f, k) =>
    f.anio < anioJubilacion ? serie[k] : f.anio < anioJubilacion + anios ? 12 * benchmarkPension : 0,
  );

  const ultimoIngreso = ingresoDelAnio(s, anioJubilacion - 1);
  return {
    filas,
    jubilacion,
    fondoJubilacion: F,
    fondoJubilacionNominal: F * Math.pow(1 + s.inflacion, mesesTotales / 12),
    totalAportado,
    totalAportadoObligatorio: totalObl,
    mesesAporte,
    accedePensionMinima,
    usaPensionMinima,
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
      benchmarkFondo: saldoBench,
      benchmarkPension,
      benchmarkVan: van(flujosBenchAportes, s.tasaDescuento),
    },
  };
}
