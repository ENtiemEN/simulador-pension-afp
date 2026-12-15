// Resultados de los 5 escenarios rápidos y el ?s= de cada uno (para capturas y documentación)
import { DEFAULTS } from "../web/src/modelo/parametros";
import { simular } from "../web/src/modelo/motor";
import { montecarlo } from "../web/src/modelo/montecarlo";
import { PRESETS } from "../web/src/components/presets";

const f = (n: number) => Math.round(n).toLocaleString("en-US");
for (const p of PRESETS) {
  const s = { ...DEFAULTS, ...p.s };
  const r = simular(s);
  const mc = montecarlo(s, 1500);
  console.log(
    `${p.nombre.padEnd(28)} fondo ${f(r.fondoJubilacion)} | pensión ${f(r.pensionMensual)} | aportado ${f(r.totalAportado)} | cobrado ${f(r.totalCobrado)} | herencia ${f(r.herencia)} | reemplazo ${(r.tasaReemplazo * 100).toFixed(0)}% | VAN ${f(r.evaluacion.van)} | TIR ${((r.evaluacion.tir ?? 0) * 100).toFixed(2)}% | recupera ${r.evaluacion.edadRecuperacion} | bench ${f(r.evaluacion.benchmarkPension)} | P10/50/90 ${f(mc.pension.p10)}/${f(mc.pension.p50)}/${f(mc.pension.p90)}`,
  );
  console.log("  ?s=" + encodeURIComponent(Buffer.from(encodeURIComponent(JSON.stringify(s))).toString("base64")));
}
