import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { NOMBRE_TIPO } from "../components/etapas";
import * as f from "../components/formato";
import { Dato, ESTADO, Reporte, texto as textoDe } from "./datos";

// jsPDF mide mal el espacio duro y desalinea las columnas: aquí va uno normal.
const plano = (t: string) => t.replace(/\u00a0/g, " ");
const soles = (x: number) => plano(f.soles(x));
const miles = (x: number) => plano(f.miles(x));
const pct = (x: number, dec?: number) => plano(f.pct(x, dec));
const texto = (d: Dato) => plano(textoDe(d));

type RGB = [number, number, number];
const TINTA: RGB = [31, 27, 22];
const GRIS: RGB = [94, 85, 74];
const LINEA: RGB = [222, 215, 204];
const VERDE: RGB = [31, 92, 69];
const VERDE_CLARO: RGB = [205, 219, 211];
const ARENA: RGB = [217, 208, 194];
const FONDO: RGB = [247, 244, 238];
const M = 16; // margen, mm
const ANCHO = 210 - 2 * M;

/** Fondo acumulado por edad, dibujado en vector: aportes abajo, intereses encima. */
function grafico(doc: jsPDF, rep: Reporte, y: number, alto: number) {
  const { r, s } = rep;
  const x0 = M + 16;
  const w = ANCHO - 16;
  let puesto = s.saldoInicial;
  const pts = [{ e: s.edadInicio, a: puesto, t: puesto }];
  for (const x of r.filas) {
    puesto += x.aporteObligatorio + x.aporteVoluntario;
    pts.push({ e: x.edad + 1, a: Math.min(puesto, x.saldo), t: x.saldo });
  }
  const max = Math.max(...pts.map((p) => p.t), 1);
  const bruto = max / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(bruto)));
  const paso = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= bruto)!;
  const tope = Math.ceil(max / paso) * paso;
  const X = (e: number) => x0 + ((e - s.edadInicio) / (s.edadJubilacion - s.edadInicio)) * w;
  const Y = (v: number) => y + alto - (v / tope) * alto;

  const area = (arriba: number[], abajo: number[], color: RGB) => {
    const c = [...pts.map((p, i) => [X(p.e), Y(arriba[i])]), ...pts.map((p, i) => [X(p.e), Y(abajo[i])]).reverse()];
    doc.setFillColor(...color);
    doc.lines(c.slice(1).map((p, i) => [p[0] - c[i][0], p[1] - c[i][1]]), c[0][0], c[0][1], [1, 1], "F", true);
  };
  doc.setFontSize(8).setFont("helvetica", "normal").setTextColor(...GRIS).setLineWidth(0.2).setDrawColor(...LINEA);
  for (let v = 0; v <= tope + 1e-6; v += paso) {
    doc.line(x0, Y(v), x0 + w, Y(v));
    doc.text(miles(v).replace(/^S\/\s/, ""), x0 - 2, Y(v) + 1, { align: "right" });
  }
  area(pts.map((p) => p.a), pts.map(() => 0), ARENA);
  area(pts.map((p) => p.t), pts.map((p) => p.a), VERDE_CLARO);
  doc.setDrawColor(...VERDE).setLineWidth(0.6);
  for (let i = 1; i < pts.length; i++) doc.line(X(pts[i - 1].e), Y(pts[i - 1].t), X(pts[i].e), Y(pts[i].t));
  const salto = s.edadJubilacion - s.edadInicio > 12 ? 5 : 1;
  for (let e = s.edadInicio; e <= s.edadJubilacion; e += salto) doc.text(String(e), X(e), y + alto + 4, { align: "center" });
}

export function crearPdf(rep: Reporte): ArrayBuffer {
  const { r, s } = rep;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setProperties({ title: `Reporte de pensión AFP: ${rep.nombre}` });
  const fin = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const titulo = (t: string, y: number) => doc.setFont("helvetica", "bold").setFontSize(11).setTextColor(...TINTA).text(t, M, y);
  const parrafos = (lista: string[], y: number) => {
    doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...GRIS);
    for (const n of lista) {
      const l = doc.splitTextToSize(plano(n), ANCHO) as string[];
      doc.text(l, M, y);
      y += l.length * 4.2 + 1.5;
    }
    return y;
  };
  const base = {
    theme: "plain" as const,
    margin: { left: M, right: M, bottom: 18 },
    styles: { font: "helvetica", fontSize: 9, textColor: TINTA, cellPadding: { top: 1.3, bottom: 1.3, left: 1.5, right: 1.5 }, lineColor: LINEA, lineWidth: { bottom: 0.2 } },
    headStyles: { fontStyle: "bold" as const, fillColor: FONDO },
  };

  // Página 1: resultado, gráfico y datos ingresados
  doc.setFont("helvetica", "bold").setFontSize(16).setTextColor(...TINTA).text("Reporte de pensión AFP", M, 20);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...GRIS);
  doc.text(`Simulación: ${rep.nombre}`, M, 26);
  doc.text(rep.fecha, 210 - M, 26, { align: "right" });

  const claves = [rep.resultados[0], rep.resultados[1], rep.resultados.find((d) => d.etiqueta.startsWith("Fondo acumulado"))!];
  const cw = (ANCHO - 8) / 3;
  claves.forEach((d, i) => {
    const x = M + i * (cw + 4);
    doc.setFillColor(...FONDO).roundedRect(x, 31, cw, 19, 2, 2, "F");
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(...GRIS).text(d.etiqueta, x + 4, 37);
    doc.setFont("helvetica", "bold").setFontSize(15).setTextColor(...(i === 0 ? VERDE : TINTA)).text(texto(d), x + 4, 45);
  });

  titulo("Fondo acumulado por edad", 59);
  doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(...GRIS);
  doc.setFillColor(...ARENA).rect(118, 56.4, 3, 3, "F").text(`Aportes ${miles(r.totalAportado + s.saldoInicial)}`, 122.5, 59);
  doc.setFillColor(...VERDE_CLARO).rect(156, 56.4, 3, 3, "F").text(`Intereses ${miles(r.fondoJubilacion - r.totalAportado - s.saldoInicial)}`, 160.5, 59);
  grafico(doc, rep, 64, 48);

  titulo("Datos ingresados", 126);
  const mitades = [
    { grupos: rep.entradas.slice(0, 2), margin: { left: M, right: 107, bottom: 18 } },
    { grupos: rep.entradas.slice(2), margin: { left: 107, right: M, bottom: 18 } },
  ];
  let abajo = 0;
  for (const m of mitades) {
    autoTable(doc, {
      ...base,
      startY: 129,
      margin: m.margin,
      styles: { ...base.styles, fontSize: 8 },
      columnStyles: { 0: { cellWidth: 38 }, 1: { halign: "right" } },
      body: m.grupos.flatMap((g) => [[{ content: g.grupo, colSpan: 2, styles: { fontStyle: "bold" as const, fillColor: FONDO } }], ...g.datos.map((d) => [d.etiqueta, texto(d)])]),
    });
    abajo = Math.max(abajo, fin());
  }
  const altoAvisos = rep.avisos.length * 6;
  if (abajo + 8 + altoAvisos > 280) {
    doc.addPage();
    abajo = 12;
  }
  parrafos(rep.avisos, abajo + 8);

  // Detalle, análisis, comparaciones y método
  doc.addPage();
  titulo("Resultados", 20);
  autoTable(doc, { ...base, startY: 23, columnStyles: { 1: { halign: "right" } }, body: rep.resultados.map((d) => [d.etiqueta, texto(d)]) });

  let y = fin() + 10;
  const salto = (alto: number) => {
    if (y + alto < 279) return;
    doc.addPage();
    y = 20;
  };
  titulo("Análisis", y);
  y = parrafos(rep.analisis, y + 6) + 5;

  salto(75);
  titulo("AFP frente a fondo indexado", y);
  autoTable(doc, {
    ...base,
    startY: y + 3,
    head: [["", "AFP", "Fondo indexado"]],
    body: rep.indexado.filas.map((d) => [d.concepto, soles(d.afp), soles(d.indexado)]),
    didParseCell: (c) => {
      if (c.column.index > 0) c.cell.styles.halign = "right";
    },
  });
  y = parrafos(rep.indexado.notas, fin() + 6) + 5;

  const cols = rep.comparacion;
  if (cols.length) {
    salto(100);
    titulo("Comparación de escenarios", y);
    autoTable(doc, {
    ...base,
    startY: y + 3,
    head: [["", ...cols.map((c) => c.nombre)]],
    body: cols[0].valores.map((d, i) => [d.etiqueta, ...cols.map((c) => texto(c.valores[i]))]),
    didParseCell: (c) => {
      if (c.column.index > 0) c.cell.styles.halign = "right";
      if (c.section === "body" && cols[c.column.index - 1]?.nombre === rep.nombre) c.cell.styles.textColor = VERDE;
    },
    });
    y = fin() + 10;
  }

  salto(40);
  titulo("Cómo se calculó", y);
  const notas = [
    `Tasa real (${s.metodoReal === "simple" ? "tasa de interés menos inflación" : "fórmula de Fisher"}): ${plano(rep.calculoReal)}. Después de la comisión de ${pct(s.comision, 2)}: ${pct(r.tasas.neta, 2)}.`,
    "Cada mes, el saldo anterior gana la tasa real neta y se suma el aporte. Al jubilarse, el fondo se convierte en pensión según la forma de cobro y la esperanza de vida.",
  ];
  parrafos(notas, y + 6);

  // Anexo
  doc.addPage();
  titulo("Anexo: proyección anual, en soles de hoy", 20);
  const g = (v: number) => (v ? soles(v) : "-");
  autoTable(doc, {
    ...base,
    startY: 23,
    styles: { ...base.styles, fontSize: 8, cellPadding: { top: 0.8, bottom: 0.8, left: 1.5, right: 1.5 } },
    head: [["Edad", "Trabajo", "Estado", "Ingreso mensual", "Aporte del año", "Interés del año", "Pensión mensual", "Saldo"]],
    body: [
      ...r.filas.map((f) => [String(f.edad), NOMBRE_TIPO[f.tipo], ESTADO[f.estado] + (f.meses > 0 && f.meses < 12 ? ` ${f.meses} meses` : ""), g(f.ingreso), g(f.aporteObligatorio + f.aporteVoluntario), g(f.rentabilidad), "-", soles(f.saldo)]),
      ...r.jubilacion.map((j) => [String(j.edad), "-", "Jubilación", "-", "-", "-", soles(j.pensionMensual), s.modalidad === "retiro-programado" ? soles(j.saldo) : "-"]),
    ],
    didParseCell: (c) => {
      if (c.column.index > 2) c.cell.styles.halign = "right";
    },
  });

  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i).setFont("helvetica", "normal").setFontSize(8).setTextColor(...GRIS);
    doc.text("Simulador de pensión AFP", M, 287);
    doc.text(`${i} de ${n}`, 210 - M, 287, { align: "right" });
  }
  return doc.output("arraybuffer");
}
