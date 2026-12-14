import { DEFAULTS } from "../web/src/modelo/parametros";
import { simular } from "../web/src/modelo/motor";
import { optimizar } from "../web/src/modelo/optimizador";
import { montecarlo } from "../web/src/modelo/montecarlo";
let t = Date.now(); for (let i = 0; i < 20; i++) simular(DEFAULTS); console.log("20 sims", Date.now() - t, "ms");
t = Date.now(); optimizar(DEFAULTS, "pension"); console.log("grid", Date.now() - t, "ms");
t = Date.now(); montecarlo(DEFAULTS, 2000); console.log("mc2000", Date.now() - t);
t = Date.now(); const c = optimizar(DEFAULTS, "pensionSegura"); console.log("segura", Date.now() - t, "ms", c.slice(0, 3).map(x => [x.modoEmpresario, x.voluntario, x.fondo, x.modalidad, x.edadJubilacion, Math.round(x.pensionP10!)]));
const e = optimizar(DEFAULTS, "eficiencia"); console.log(e.slice(0, 3).map(x => [x.modoEmpresario, x.voluntario, x.fondo, x.modalidad, x.edadJubilacion, x.eficiencia.toFixed(2)]));
