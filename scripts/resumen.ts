// Resultados de los tres escenarios de referencia. Uso (desde web/): npx tsx ../scripts/resumen.ts
import { simular } from "../web/src/modelo/motor";
import { PRESETS } from "../web/src/components/presets";

const f = (n: number) => Math.round(n).toLocaleString("en-US");
for (const p of PRESETS) {
  const r = simular(p.s);
  console.log(
    `${p.nombre.padEnd(11)} fondo ${f(r.fondoJubilacion)} (nominal ${f(r.fondoJubilacionNominal)}) | pensión ${f(r.pensionMensual)}/mes ${f(r.pensionAnual)}/año | aportado ${f(r.totalAportado)} | ${r.anios.aporta} años de aporte, ${r.anios.laguna} de laguna | real ${(r.tasas.real * 100).toFixed(2)} % | último sueldo ${f(r.ultimoIngreso)} | reemplazo ${(r.tasaReemplazo * 100).toFixed(0)} % | VAN ${f(r.evaluacion.van)} | TIR ${((r.evaluacion.tir ?? 0) * 100).toFixed(2)} % | mínima ${r.usaPensionMinima}`,
  );
}
