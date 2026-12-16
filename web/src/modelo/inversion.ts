/**
 * AFP frente a un fondo indexado. Todo en soles de hoy.
 *   bruta = (1 + r_USD)(1 + depreciación)(1 − comisión) − 1     real = bruta menos inflación, con el método elegido
 *   impuesto = t · (fondo − costo), con el costo en soles de cada año (la inflación no lo reajusta)
 * Los dos fondos se convierten en ingreso mensual con la misma tasa y hasta la misma edad.
 */
import { cuotaAnualidad, tasaReal } from "./finanzas";
import { AnioLaboral, etapaALaEdad, planLaboral, Resultado, simular } from "./motor";
import { montecarlo, normal, Percentiles, percentiles, rng, sortear } from "./montecarlo";
import { Supuestos } from "./parametros";

export function tasasIndexado(s: Supuestos) {
  const x = s.indexado;
  const bruta = (1 + x.rentUSD) * (1 + x.depreciacion) * (1 - x.comision) - 1;
  return { bruta, real: tasaReal(bruta, s.inflacion, s.metodoReal) };
}

export interface Acumulado {
  saldos: number[]; // fin de cada año, antes de impuesto
  impuesto: number;
  neto: number;
}

/** Invierte cada mes lo que indique `aporte`. `retorno` devuelve la tasa bruta de cada año. */
export function acumular(s: Supuestos, plan: AnioLaboral[], inicial: number, aporte: (p: AnioLaboral) => number, retorno: (t: number) => number = () => tasasIndexado(s).bruta): Acumulado {
  let saldo = inicial;
  let costo = inicial;
  const erosion = Math.pow(1 + s.inflacion, -1 / 12);
  const saldos = plan.map((p, t) => {
    const rm = Math.pow(1 + Math.max(-0.99, tasaReal(retorno(t), s.inflacion, s.metodoReal)), 1 / 12);
    const a = aporte(p);
    for (let m = 0; m < 12; m++) {
      const pone = m >= 12 - p.meses ? a : 0;
      saldo = saldo * rm + pone;
      costo = costo * erosion + pone;
    }
    return saldo;
  });
  const impuesto = s.indexado.impuesto * Math.max(0, saldo - costo);
  return { saldos, impuesto, neto: saldo - impuesto };
}

/** Ingreso mensual que agota un monto justo a la edad de fallecimiento. */
export const ingresoMensual = (s: Supuestos, monto: number) => cuotaAnualidad(monto, s.rentRetiroProgramado, s.edadMuerte - s.edadJubilacion) / 12;

export interface Opcion {
  fondo: number; // disponible al jubilarse, ya sin impuesto
  impuesto: number;
  mensual: number;
  saldos: number[];
}

export interface Comparacion {
  mismoDinero: { afp: Opcion; indexado: Opcion };
  ahorro: { pct: number; esEjemplo: boolean; afp: Opcion; indexado: Opcion };
  capital: { edad: number; monto: number; valor: number }[];
}

/** Si no hay ahorro extra, se ilustra con este porcentaje. */
export const AHORRO_EJEMPLO = 0.05;

const deAfp = (s: Supuestos, r: Resultado): Opcion => ({ fondo: r.fondoJubilacion, impuesto: 0, mensual: ingresoMensual(s, r.fondoJubilacion), saldos: r.filas.map((f) => f.saldo) });

export function comparar(s0: Supuestos): Comparacion {
  const enAfp = { ...s0, destinoExtra: "afp" as const };
  const r = simular(enAfp);
  const mismo = acumular(s0, r.filas, s0.saldoInicial, (p) => p.obligatorio + p.extra);

  const esEjemplo = s0.ahorroExtra === 0;
  const s = { ...enAfp, ahorroExtra: esEjemplo ? AHORRO_EJEMPLO : s0.ahorroExtra };
  const rTodo = simular(s);
  const rSeparado = simular({ ...s, destinoExtra: "indexado" });
  const extra = acumular(s, rSeparado.filas, 0, (p) => p.extra);
  const total = rSeparado.fondoJubilacion + extra.neto;

  const plan = planLaboral(s0);
  const capital = s0.etapas.flatMap((e) => {
    const edad = e === s0.etapas[0] ? s0.edadInicio : e.edad;
    if (e.tipo !== "empresario" || e.capital <= 0 || edad >= s0.edadJubilacion || etapaALaEdad(s0, edad) !== e) return [];
    return [{ edad, monto: e.capital, valor: acumular(s0, plan.slice(edad - s0.edadInicio), e.capital, () => 0).neto }];
  });

  return {
    mismoDinero: { afp: deAfp(s0, r), indexado: { fondo: mismo.neto, impuesto: mismo.impuesto, mensual: ingresoMensual(s0, mismo.neto), saldos: mismo.saldos } },
    ahorro: {
      pct: s.ahorroExtra,
      esEjemplo,
      afp: deAfp(s, rTodo),
      indexado: { fondo: total, impuesto: extra.impuesto, mensual: ingresoMensual(s, total), saldos: rSeparado.filas.map((f, i) => f.saldo + extra.saldos[i]) },
    },
    capital,
  };
}

/** Ahorro extra acumulado en el fondo indexado, si el usuario eligió ese destino. */
export function ahorroIndexado(s: Supuestos, r: Resultado): number {
  return s.destinoExtra === "indexado" && s.ahorroExtra > 0 ? acumular(s, r.filas, 0, (p) => p.extra).neto : 0;
}

/** Rango del ingreso mensual con el mismo dinero en cada opción (Monte Carlo). */
export function rangos(s0: Supuestos, n = 1000, semilla = 2027): { afp: Percentiles; indexado: Percentiles } {
  const s = { ...s0, destinoExtra: "afp" as const };
  const f = montecarlo(s, n, semilla).fondo;
  const k = ingresoMensual(s, 1);
  const u = rng(semilla + 1);
  const plan = planLaboral(s);
  const { bruta } = tasasIndexado(s);
  const ix = Array.from({ length: n }, () => k * acumular(s, plan, s.saldoInicial, (p) => p.obligatorio + p.extra, () => sortear(bruta, s.indexado.volatilidad, normal(u))).neto);
  return { afp: { p10: k * f.p10, p25: k * f.p25, p50: k * f.p50, p75: k * f.p75, p90: k * f.p90, media: k * f.media }, indexado: percentiles(ix) };
}
