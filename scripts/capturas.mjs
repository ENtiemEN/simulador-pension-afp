// Genera entrega/: capturas de los tres escenarios, pantallas principales y un PDF y Excel de ejemplo.
// Uso, con la app corriendo (npm run build && npx next start -p 3457, desde web/): node scripts/capturas.mjs
import { mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { abrirNavegador, espera } from "./navegador.mjs";

const U = process.env.URL_APP ?? "http://localhost:3457";
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), "../entrega");
rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, "capturas"), { recursive: true });
const b = await abrirNavegador();
await b.cmd("Page.setDownloadBehavior", { behavior: "allow", downloadPath: OUT });
await b.tamano(1440, 900, 2);
const cap = (n) => b.captura(join(OUT, "capturas", n + ".png"));

for (const [i, p] of ["basico", "intermedio", "optimista"].entries()) {
  await b.ir(`${U}/?p=${p}`);
  await cap(`0${i + 1}_escenario_${p}`);
}
await b.ir(`${U}/?p=intermedio`);
for (const [n, datos, vista] of [["04_aportes_y_lagunas", "Aportes", "Ingresos"], ["05_tasas_e_inflacion", "Tasas", "Pensión"], ["06_jubilacion_y_tabla", "Jubilación", "Tabla anual"]]) {
  await b.pulsar(datos);
  await b.pulsar(vista);
  await cap(n);
}
for (const [n, ruta] of [["07_comparar_escenarios", "escenarios"], ["08_reporte", "reporte"], ["09_riesgo", "analisis/riesgo"], ["10_van_tir", "analisis/van-tir"], ["11_que_conviene", "analisis/que-conviene"], ["12_metodologia", "metodologia"]]) {
  await b.ir(`${U}/${ruta}`);
  await cap(n);
}
await b.ir(`${U}/reporte`);
for (const f of ["Descargar PDF", "Descargar Excel"]) {
  await b.pulsar(f);
  await espera(3000);
}
await b.cerrar();
console.log("Listo:", OUT);
