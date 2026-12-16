// Genera entrega/: capturas y reportes (PDF y Excel) de las tres plantillas y de una carrera con tres etapas.
// Uso, con la app corriendo (npm run build && npx next start -p 3457, desde web/): node scripts/capturas.mjs
import { mkdirSync, readdirSync, unlinkSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { abrirNavegador, espera } from "./navegador.mjs";

const U = process.env.URL_APP ?? "http://localhost:3457";
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), "../entrega");
mkdirSync(join(OUT, "capturas"), { recursive: true });
// Uno por uno: en Windows, rmSync no borra la carpeta si la ruta tiene tildes.
for (const d of [OUT, join(OUT, "capturas")]) for (const f of readdirSync(d, { withFileTypes: true })) if (f.isFile()) unlinkSync(join(d, f.name));
const b = await abrirNavegador();
await b.cmd("Page.setDownloadBehavior", { behavior: "allow", downloadPath: OUT });
await b.tamano(1440, 900, 2);
const cap = (n) => b.captura(join(OUT, "capturas", n + ".png"));

const descargar = async () => {
  await b.ir(`${U}/reporte`);
  for (const f of ["Descargar PDF", "Descargar Excel"]) {
    await b.pulsar(f);
    await espera(3000);
  }
};
const marcar = (nombre) => b.js(`document.querySelector('input[aria-label="Comparar ${nombre}"]').click()`);

// 1. Las tres plantillas que pide la tarea y su comparación.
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
await b.ir(`${U}/escenarios`);
await marcar("Básico");
await marcar("Optimista");
await espera(500);
await cap("07_comparar_escenarios");
await descargar();

// 2. Una carrera con tres etapas: dependiente, independiente y empresario.
await b.js("localStorage.clear()");
await b.ir(U);
await b.escribir("Nombre de la simulación", "Carrera de tres etapas");
await b.escribir("Empieza a los", 22);
for (const [tipo, edad, ingreso] of [["Independiente", 30, 5000], ["Empresario", 38, 9000]]) {
  await b.pulsar("Agregar etapa");
  await b.pulsar(tipo);
  await b.escribir("Empieza a los", edad);
  await b.escribir("Ingreso mensual", ingreso);
  await b.escribir("Aumento", 0);
}
await b.escribir("Sueldo en planilla", 4000);
await b.escribir("Capital inicial", 30000);
await b.escribir("Sin ingreso", 6);
await cap("08_carrera_tres_etapas");
for (const [n, pestana] of [["09_afp_vs_indexado", "AFP vs. indexado"], ["10_riesgo", "Riesgo"], ["11_van_tir", "VAN y TIR"], ["12_que_conviene", "Qué conviene"]]) {
  await b.pulsar(pestana);
  await espera(2500);
  await cap(n);
}
await descargar();
await cap("13_reporte");
await b.ir(`${U}/metodologia`);
await cap("14_metodologia");
if (b.errores.length) console.log("Errores en la página:", b.errores);
await b.cerrar();
console.log("Listo:", OUT);
