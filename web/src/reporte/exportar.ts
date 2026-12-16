import { armarReporte, DatosExportar } from "./datos";

/** Genera el archivo en el navegador. Las librerías se descargan solo al exportar. */
export async function exportar(formato: "pdf" | "excel", sim: DatosExportar) {
  const rep = armarReporte(sim, new Date().toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" }));
  const datos = formato === "pdf" ? (await import("./pdf")).crearPdf(rep) : await (await import("./excel")).crearExcel(rep);
  const tipo = formato === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  const url = URL.createObjectURL(new Blob([datos], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `reporte-afp-${sim.nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "simulacion"}.${formato === "pdf" ? "pdf" : "xlsx"}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
