/**
 * Mortalidad de Gompertz μ(x) = A·e^{Bx}, calibrada para que la esperanza de vida
 * de un hombre de 65 años sea 22.5 años (vive hasta ~87.5), como en las tablas SBS SPP-2017.
 */
export const EDAD_MAX = 110;
const B = 0.105;
const E65_OBJETIVO = 22.5;

/** Probabilidad de que alguien de edad x siga vivo a la edad x + t. */
function supervivenciaA(A: number, x: number, t: number): number {
  return Math.exp((-A / B) * Math.exp(B * x) * (Math.exp(B * t) - 1));
}

function esperanzaA(A: number, x: number): number {
  // esperanza completa ≈ suma de supervivencias anuales + 0.5
  let e = 0;
  for (let t = 1; x + t <= EDAD_MAX; t++) e += supervivenciaA(A, x, t);
  return e + 0.5;
}

const A = (() => {
  let lo = 1e-7;
  let hi = 1e-3;
  for (let k = 0; k < 100; k++) {
    const mid = Math.sqrt(lo * hi);
    if (esperanzaA(mid, 65) > E65_OBJETIVO) lo = mid;
    else hi = mid;
  }
  return Math.sqrt(lo * hi);
})();

export const supervivencia = (x: number, t: number) => supervivenciaA(A, x, t);
export const esperanzaVida = (x: number) => esperanzaA(A, x);

/** Valor de una renta anual anticipada de 1 sol, vitalicia desde la edad x, a la tasa i. */
export function anualidadVitalicia(x: number, i: number): number {
  let a = 0;
  for (let t = 0; x + t <= EDAD_MAX; t++) a += supervivencia(x, t) / Math.pow(1 + i, t);
  return a;
}

/** Edad de muerte del percentil p (0–1) para alguien que llegó vivo a la edad x. */
export function percentilMuerte(x: number, p: number): number {
  for (let t = 0; x + t <= EDAD_MAX; t += 0.25) if (1 - supervivencia(x, t) >= p) return x + t;
  return EDAD_MAX;
}

/** Probabilidad de seguir vivo a cada edad, condicionada a llegar vivo a x. */
export function curvaSupervivencia(x: number): { edad: number; prob: number }[] {
  const out = [];
  for (let e = x; e <= EDAD_MAX; e++) out.push({ edad: e, prob: supervivencia(x, e - x) });
  return out;
}
