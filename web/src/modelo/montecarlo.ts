/**
 * Monte Carlo: cada año, la rentabilidad de cada fondo es lognormal,
 * con la media y la volatilidad de los supuestos:
 *   ln(1+R) ~ N(μ, σ²),  σ² = ln(1 + s²/(1+m)²),  μ = ln(1+m) − σ²/2
 */
import { Fondo, Supuestos } from "./parametros";
import { efectivaDe, simular } from "./motor";

/** Generador pseudoaleatorio reproducible (mulberry32). */
export function rng(semilla: number) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normal(u: () => number): number {
  const u1 = Math.max(u(), 1e-12);
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u());
}

/** Rentabilidad lognormal de un año, con media m y desviación sd, para un choque normal z. */
export function sortear(m: number, sd: number, z: number): number {
  const sig2 = Math.log(1 + (sd * sd) / ((1 + m) * (1 + m)));
  return Math.exp(Math.log(1 + m) - sig2 / 2 + Math.sqrt(sig2) * z) - 1;
}

export interface ResultadoMC {
  n: number;
  pension: Percentiles;
  fondo: Percentiles;
  van: Percentiles;
  totalCobrado: Percentiles;
  probSobreMinima: number;
  histograma: { desde: number; hasta: number; cantidad: number }[];
  abanico: { edad: number; p10: number; p25: number; p50: number; p75: number; p90: number }[];
}

export type Percentiles = { p10: number; p25: number; p50: number; p75: number; p90: number; media: number };

export function percentiles(v: number[]): Percentiles {
  const o = [...v].sort((a, b) => a - b);
  const q = (p: number) => o[Math.min(o.length - 1, Math.floor(p * o.length))];
  return { p10: q(0.1), p25: q(0.25), p50: q(0.5), p75: q(0.75), p90: q(0.9), media: o.reduce((a, b) => a + b, 0) / o.length };
}

export function montecarlo(s: Supuestos, n = 2000, semilla = 2027): ResultadoMC {
  const u = rng(semilla);
  const pensiones: number[] = [];
  const fondos: number[] = [];
  const vans: number[] = [];
  const totales: number[] = [];
  const saldosPorEdad = new Map<number, number[]>();

  for (let k = 0; k < n; k++) {
    // Un mismo shock de mercado por año para todos los fondos, escalado por su volatilidad.
    const shocks = new Map<number, number>();
    const gen = (edad: number, f: Fondo) => {
      if (!shocks.has(edad)) shocks.set(edad, normal(u));
      return sortear(efectivaDe(s, f), s.volatilidad[f], shocks.get(edad)!);
    };
    const r = simular(s, gen);
    pensiones.push(r.pensionMensual);
    fondos.push(r.fondoJubilacion);
    vans.push(r.evaluacion.van);
    totales.push(r.totalCobrado);
    for (const f of r.filas) {
      if (!saldosPorEdad.has(f.edad)) saldosPorEdad.set(f.edad, []);
      saldosPorEdad.get(f.edad)!.push(f.saldo);
    }
  }

  const pc = percentiles(pensiones);
  const min = Math.min(...pensiones);
  const max = pc.p90 * 1.6;
  const bins = 24;
  const ancho = (max - min) / bins || 1;
  const histograma = Array.from({ length: bins }, (_, i) => ({ desde: min + i * ancho, hasta: min + (i + 1) * ancho, cantidad: 0 }));
  for (const p of pensiones) histograma[Math.min(bins - 1, Math.floor((p - min) / ancho))].cantidad++;

  return {
    n,
    pension: pc,
    fondo: percentiles(fondos),
    van: percentiles(vans),
    totalCobrado: percentiles(totales),
    probSobreMinima: pensiones.filter((p) => p >= s.pensionMinima).length / n,
    histograma,
    abanico: [...saldosPorEdad.entries()].map(([edad, v]) => {
      const p = percentiles(v);
      return { edad, p10: p.p10, p25: p.p25, p50: p.p50, p75: p.p75, p90: p.p90 };
    }),
  };
}
