import ExcelJS from "exceljs";
import { NOMBRE_TIPO } from "../components/etapas";
import { Dato, ESTADO, Reporte } from "./datos";

const FORMATO: Record<Dato["tipo"], string | undefined> = { soles: '"S/" #,##0', pct: "0.00%", anios: '0 "años"', numero: "0", texto: undefined };
const VERDE = "FF1F5C45";
const ARENA = "FFEFE9DF";

function poner(c: ExcelJS.Cell, d: Dato) {
  c.value = d.valor;
  const f = FORMATO[d.tipo];
  if (f) c.numFmt = f;
  c.alignment = { horizontal: "right", vertical: "top", wrapText: d.tipo === "texto" };
}

function cabecera(h: ExcelJS.Worksheet, fila: number) {
  h.getRow(fila).eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: VERDE } };
    c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  });
}

/** Tabla con cabecera fija; las columnas con formato S/ guardan números, no texto. */
function tabla(libro: ExcelJS.Workbook, nombre: string, columnas: [string, number, Dato["tipo"]][], filas: (string | number)[][]) {
  const h = libro.addWorksheet(nombre, { views: [{ state: "frozen", ySplit: 1 }] });
  h.columns = columnas.map(([header, width, tipo]) => ({ header, width, style: FORMATO[tipo] ? { numFmt: FORMATO[tipo] } : {} }));
  h.addRows(filas);
  cabecera(h, 1);
  h.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columnas.length } };
  return h;
}

export async function crearExcel(rep: Reporte): Promise<ArrayBuffer> {
  const { r, s } = rep;
  const libro = new ExcelJS.Workbook();
  libro.title = `Reporte de pensión AFP: ${rep.nombre}`;

  const h = libro.addWorksheet("Resumen", { views: [{ showGridLines: false }] });
  h.columns = [{ width: 44 }, { width: 42 }];
  h.addRow(["Reporte de pensión AFP"]).font = { bold: true, size: 14 };
  h.addRow([`Simulación: ${rep.nombre}`, rep.fecha]);
  h.getCell("B2").alignment = { horizontal: "right" };
  const bloque = (titulo: string, datos: Dato[]) => {
    h.addRow([]);
    const t = h.addRow([titulo, ""]);
    t.font = { bold: true };
    t.eachCell((c) => (c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ARENA } }));
    for (const d of datos) poner(h.addRow([d.etiqueta]).getCell(2), d);
  };
  bloque("Resultados", rep.resultados);
  for (const e of rep.entradas) bloque(e.grupo, e.datos);
  bloque("Cálculo de la tasa real", [{ etiqueta: s.metodoReal === "simple" ? "Tasa de interés menos inflación" : "Fórmula de Fisher", valor: rep.calculoReal, tipo: "texto" }]);
  h.addRow([]);
  h.addRow(["Análisis"]).font = { bold: true };
  for (const a of rep.analisis) h.addRow([a]);
  h.addRow([]);
  for (const a of rep.avisos) h.addRow([a]).font = { italic: true, color: { argb: "FF5E554A" } };

  tabla(
    libro,
    "Proyección anual",
    [["Año", 8, "numero"], ["Edad", 8, "numero"], ["Trabajo", 16, "texto"], ["Estado", 20, "texto"], ["Meses con ingreso", 12, "numero"], ["Ingreso mensual", 16, "soles"], ["Aporte obligatorio del año", 18, "soles"], ["Aporte voluntario del año", 18, "soles"], ["Interés del año", 16, "soles"], ["Saldo en soles de hoy", 18, "soles"], ["Saldo en soles de ese año", 18, "soles"]],
    r.filas.map((f) => [f.anio, f.edad, NOMBRE_TIPO[f.tipo], ESTADO[f.estado], f.meses, f.ingreso, f.aporteObligatorio, f.aporteVoluntario, f.rentabilidad, f.saldo, f.saldoNominal]),
  );
  tabla(
    libro,
    "Jubilación",
    [["Año", 8, "numero"], ["Edad", 8, "numero"], ["Pensión mensual", 18, "soles"], ["Pensión anual", 18, "soles"], ["Saldo al final del año", 20, "soles"]],
    r.jubilacion.map((j) => [j.anio, j.edad, j.pensionMensual, 12 * j.pensionMensual, j.saldo]),
  );

  const ix = tabla(
    libro,
    "AFP vs indexado",
    [["Concepto", 52, "texto"], ["AFP", 18, "soles"], ["Fondo indexado", 18, "soles"]],
    rep.indexado.filas.map((d) => [d.concepto, d.afp, d.indexado]),
  );
  ix.addRow([]);
  for (const n of rep.indexado.notas) ix.addRow([n]).font = { italic: true, color: { argb: "FF5E554A" } };

  if (!rep.comparacion.length) return (await libro.xlsx.writeBuffer()) as ArrayBuffer;
  const c = libro.addWorksheet("Escenarios", { views: [{ state: "frozen", ySplit: 1, xSplit: 1 }] });
  c.columns = [{ width: 32 }, ...rep.comparacion.map(() => ({ width: 18 }))];
  c.addRow(["Indicador", ...rep.comparacion.map((x) => x.nombre)]);
  cabecera(c, 1);
  rep.comparacion[0].valores.forEach((d, i) => {
    const fila = c.addRow([d.etiqueta]);
    rep.comparacion.forEach((x, k) => poner(fila.getCell(k + 2), x.valores[i]));
  });

  return (await libro.xlsx.writeBuffer()) as ArrayBuffer;
}
