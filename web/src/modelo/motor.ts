/**
 * Motor de simulación. Todo en soles de hoy (reales), por edades enteras.
 *
 * Acumulación (mensual):  S_m = S_{m-1}·(1 + r_m) + A_m
 *   i   = tasa efectiva anual (si se ingresa nominal: (1 + j/12)^12 − 1)
 *   r   = i − π  (simple)   o   (1 + i)/(1 + π) − 1  (Fisher)
 *   r_m = [(1 + r)(1 − c)]^{1/12} − 1
 *   A_m = (tasa obligatoria + voluntario)·remuneración
 * Jubilación (anual), según la modalidad:
 *   retiro programado: P_t = S_t / ä_x(i_RP), recalculado cada año
 *   renta vitalicia:   P   = F / ä_x(i_RV), constante de por vida
 *   retiro 95.5 %:     0.955·F en un solo pago
 */
import { APORTES_PENSION_MINIMA, EstrategiaFondo, Fondo, Supuestos, TASA_PLANILLA, tasaIndependiente } from "./parametros";
import { cuotaAnualidad, netaDeComision, nominalAEfectiva, tasaReal, tir, van } from "./finanzas";
import { anualidadVitalicia } from "./mortalidad";

/** aporta · laguna · completo (ya cumplió sus años de aporte) · sin-obligacion (independiente antes de 2028) */
export type Estado = "aporta" | "laguna" | "completo" | "sin-obligacion";

/** Tasa efectiva anual de un año dado (para Monte Carlo). Por defecto, la ingresada. */
export type GeneradorRetornos = (edad: number, fondo: Fondo) => number;

export interface AnioLaboral {
  anio: number;
  edad: number;
  estado: Estado;
  ingreso: number; // remuneración mensual sobre la que se aporta (0 si no aporta)
  tasaObligatoria: number;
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

export const efectivaDe = (s: Supuestos, f: Fondo) => (s.tipoTasa === "nominal" ? nominalAEfectiva(s.rentNominal[f]) : s.rentNominal[f]);

export function tasasDe(s: Supuestos, f: Fondo = fondoSegunEdad(s.fondo, s.edadInicio)): Tasas {
  const efectiva = efectivaDe(s, f);
  const real = tasaReal(efectiva, s.inflacion, s.metodoReal);
  return { ingresada: s.rentNominal[f], efectiva, real, neta: netaDeComision(real, s.comision) };
}

/** Remuneración mensual a una edad: último ascenso más los aumentos periódicos desde entonces. */
export function ingresoALaEdad(s: Supuestos, edad: number): number {
  let desde = s.edadInicio;
  let monto = s.ingresoInicial;
  for (const a of [...s.ascensos].sort((x, y) => x.edad - y.edad))
    if (a.edad > s.edadInicio && edad >= a.edad) {
      desde = a.edad;
      monto = a.monto;
    }
  return monto * Math.pow(1 + s.aumento.pct, Math.floor((edad - desde) / s.aumento.cadaAnios));
}

const enLaguna = (s: Supuestos, edad: number) => s.lagunas.some((l) => edad >= l.edad && edad < l.edad + l.anios);

/** Qué pasa cada año entre la edad de inicio y la jubilación. */
export function planLaboral(s: Supuestos): AnioLaboral[] {
  const limite = s.aniosAporte ?? Infinity;
  let aportados = 0;
  return Array.from({ length: s.edadJubilacion - s.edadInicio }, (_, t) => {
    const edad = s.edadInicio + t;
    const anio = s.anioInicio + t;
    const nada = { anio, edad, ingreso: 0, tasaObligatoria: 0 };
    if (enLaguna(s, edad)) return { ...nada, estado: "laguna" as const };
    if (aportados >= limite) return { ...nada, estado: "completo" as const };
    const tasaObligatoria = s.tipoAfiliado === "dependiente" ? TASA_PLANILLA : tasaIndependiente(anio);
    const ingreso = ingresoALaEdad(s, edad);
    if (tasaObligatoria + s.voluntario === 0) return { ...nada, ingreso, estado: "sin-obligacion" as const };
    aportados++;
    return { anio, edad, ingreso, tasaObligatoria, estado: "aporta" as const };
  });
}

/** Años en los que se puede aportar con las lagunas actuales: tope del campo «años de aporte». */
export const maxAniosAporte = (s: Supuestos) => planLaboral({ ...s, aniosAporte: null }).filter((p) => p.estado === "aporta").length;

export function simular(s: Supuestos, retornos: GeneradorRetornos = (_e, f) => efectivaDe(s, f)): Resultado {
  const plan = planLaboral(s);
  const horizonte = plan.length;
  const anioJubilacion = s.anioInicio + horizonte;
  const filas: FilaAnual[] = [];
  let saldo = s.saldoInicial;
  let saldoBench = s.saldoInicial;
  let mesesAporte = 12 * s.aniosAportadosPrevios;
  let totalAportado = 0;
  let totalObl = 0;
  const flujosPorAnio = new Map<number, number>();
  const sumar = (anio: number, v: number) => flujosPorAnio.set(anio, (flujosPorAnio.get(anio) ?? 0) + v);
  if (s.saldoInicial > 0) sumar(s.anioInicio, -s.saldoInicial);
  const factorBench = Math.pow(1 + s.rentBenchmark, 1 / 12);

  plan.forEach((p, t) => {
    const fondo = fondoSegunEdad(s.fondo, p.edad);
    const real = Math.max(-0.99, tasaReal(retornos(p.edad, fondo), s.inflacion, s.metodoReal));
    const rm = Math.pow(1 + netaDeComision(real, s.comision), 1 / 12) - 1;
    const aporta = p.estado === "aporta";
    const obl = aporta ? p.tasaObligatoria * p.ingreso : 0;
    const vol = aporta ? s.voluntario * p.ingreso : 0;
    let rentabilidad = 0;
    for (let m = 0; m < 12; m++) {
      const ganancia = saldo * rm;
      rentabilidad += ganancia;
      saldo += ganancia + obl + vol;
      saldoBench = saldoBench * factorBench + obl + vol;
    }
    if (obl + vol > 0) mesesAporte += 12;
    totalAportado += 12 * (obl + vol);
    totalObl += 12 * obl;
    sumar(p.anio, -12 * (obl + vol));
    filas.push({ ...p, fondo, aporteObligatorio: 12 * obl, aporteVoluntario: 12 * vol, rentabilidad, saldo, saldoNominal: saldo * Math.pow(1 + s.inflacion, t + 1) });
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
  const benchmarkPension = cuotaAnualidad(saldoBench, s.rentBenchmark, anios) / 12;
  // Benchmark: mismos aportes; el fondo alternativo se consume en cuotas iguales hasta la edad de muerte.
  const flujosBenchAportes = flujos.map((f, k) =>
    f.anio < anioJubilacion ? serie[k] : f.anio < anioJubilacion + anios ? 12 * benchmarkPension : 0,
  );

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
      sinAporte: filas.filter((f) => f.estado === "completo" || f.estado === "sin-obligacion").length,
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
      benchmarkFondo: saldoBench,
      benchmarkPension,
      benchmarkVan: van(flujosBenchAportes, s.tasaDescuento),
    },
  };
}
