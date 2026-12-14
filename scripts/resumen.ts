import { DEFAULTS, Supuestos } from "../web/src/modelo/parametros";
import { simular } from "../web/src/modelo/motor";
import { montecarlo } from "../web/src/modelo/montecarlo";
import { optimizar } from "../web/src/modelo/optimizador";
const f = (x: number) => Math.round(x).toLocaleString("en-US");
const esc: [string, Partial<Supuestos>][] = [
  ["Base: independiente legal", {}],
  ["Empresario 35 con sueldo 8k", { edadEmpresario: 35, modoEmpresario: "sueldo" }],
  ["Empresario 35 dividendos", { edadEmpresario: 35, modoEmpresario: "dividendos" }],
  ["Base + 5% voluntario", { voluntario: 0.05 }],
  ["Base + renta vitalicia", { modalidad: "renta-vitalicia" }],
  ["Base + retiro 95.5%", { modalidad: "retiro-95" }],
  ["Base + ciclo de vida", { fondo: "ciclo" }],
  ["Laguna 2040-2044", { lagunas: [{ desde: 2040, hasta: 2044 }] }],
];
for (const [n, c] of esc) {
  const r = simular({ ...DEFAULTS, ...c });
  console.log(n.padEnd(30), "fondo", f(r.fondoJubilacion), "| pensión", f(r.pensionMensual), "| aportado", f(r.totalAportado), "| total cobrado", f(r.totalCobrado), "| herencia", f(r.herencia), "| reemplazo", (r.tasaReemplazo*100).toFixed(1)+"%", "| VAN", f(r.evaluacion.van), "| TIR", r.evaluacion.tir === null ? "-" : (r.evaluacion.tir*100).toFixed(2)+"%", "| bench pensión", f(r.evaluacion.benchmarkPension), "| minima", r.usaPensionMinima);
}
const mc = montecarlo(DEFAULTS, 2000);
console.log("MC pensión P10/P50/P90", f(mc.pension.p10), f(mc.pension.p50), f(mc.pension.p90), "prob>=600", mc.probSobreMinima);
for (const o of ["pension", "van"] as const) console.log(o, optimizar(DEFAULTS, o).slice(0, 3).map(c => `${c.modoEmpresario}/${c.voluntario}/F${c.fondo}/${c.modalidad}/${c.edadJubilacion} P=${f(c.pension)} VAN=${f(c.van)}`));
