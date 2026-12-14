/** Fórmulas financieras puras (matemática financiera estándar). */

/** Cuota anual constante que agota F en n años a la tasa i (anualidad vencida). */
export function cuotaAnualidad(F: number, i: number, n: number): number {
  if (n <= 0) return 0;
  if (i === 0) return F / n;
  return (F * i) / (1 - Math.pow(1 + i, -n));
}

/** Valor actual neto de flujos anuales (t = 0, 1, 2, …). */
export function van(flujos: number[], tasa: number): number {
  return flujos.reduce((acc, f, t) => acc + f / Math.pow(1 + tasa, t), 0);
}

/** Tasa interna de retorno por bisección. Devuelve null si no hay cambio de signo. */
export function tir(flujos: number[]): number | null {
  let lo = -0.99;
  let hi = 1;
  let flo = van(flujos, lo);
  const fhi = van(flujos, hi);
  if (flo * fhi > 0) return null;
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2;
    const fm = van(flujos, mid);
    if (Math.abs(fm) < 1e-7) return mid;
    if (flo * fm < 0) {
      hi = mid;
    } else {
      lo = mid;
      flo = fm;
    }
  }
  return (lo + hi) / 2;
}

/** Rentabilidad neta de comisión sobre saldo, en términos reales. */
export function rentRealNeta(nominal: number, comision: number, inflacion: number): number {
  return ((1 + nominal) * (1 - comision)) / (1 + inflacion) - 1;
}
