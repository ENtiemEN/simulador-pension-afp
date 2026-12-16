"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { FileSpreadsheet, FileText } from "lucide-react";
import { useSim } from "@/components/SimProvider";
import { boton, Linea, Panel, soles } from "@/components/ui";
import { armarReporte, texto } from "@/reporte/datos";
import { exportar } from "@/reporte/exportar";

export default function Reporte() {
  const { s, nombre, elegidos } = useSim();
  const rep = useMemo(() => armarReporte({ s, nombre, elegidos }, ""), [s, nombre, elegidos]);
  const [estado, setEstado] = useState<"" | "pdf" | "excel" | "error">("");
  const ir = async (f: "pdf" | "excel") => {
    setEstado(f);
    try {
      await exportar(f, { s, nombre, elegidos });
      setEstado("");
    } catch {
      setEstado("error");
    }
  };
  return (
    <div className="flex flex-col gap-3 p-4 md:h-full">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[16px] font-medium">Reporte: {nombre}</h1>
          <p className="text-[12px] text-ink-3">El PDF agrega el gráfico y la tabla anual; el Excel, los datos para seguir calculando</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {estado === "error" && (
            <span role="alert" className="text-[12px] text-negative">
              No se pudo generar el archivo. Intente de nuevo
            </span>
          )}
          <button type="button" disabled={estado === "excel"} onClick={() => ir("excel")} className={boton.secundario}>
            <FileSpreadsheet size={16} strokeWidth={1.5} />
            {estado === "excel" ? "Generando" : "Descargar Excel"}
          </button>
          <button type="button" disabled={estado === "pdf"} onClick={() => ir("pdf")} className={boton.primario}>
            <FileText size={16} strokeWidth={1.5} />
            {estado === "pdf" ? "Generando" : "Descargar PDF"}
          </button>
        </div>
      </div>
      <div className="grid min-h-0 flex-1 gap-3 md:grid-cols-2 md:grid-rows-2 xl:grid-cols-[1fr_1.1fr_1.3fr] xl:grid-rows-1">
        <Panel titulo="Resultados" className="scroll-fino min-h-0 overflow-y-auto">
          {rep.resultados.map((d) => (
            <Linea key={d.etiqueta} etiqueta={d.etiqueta} valor={texto(d)} />
          ))}
          <ul className="mt-3 space-y-1 text-[12px] leading-4 text-ink-3">
            {rep.avisos.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </Panel>
        <Panel titulo="Datos ingresados" className="scroll-fino min-h-0 overflow-y-auto">
          {rep.entradas.map((g) => (
            <div key={g.grupo} className="mb-4 last:mb-0">
              <h3 className="text-[12px] text-ink-3">{g.grupo}</h3>
              {g.datos.map((d) => (
                <Linea key={d.etiqueta} etiqueta={d.etiqueta} valor={texto(d)} />
              ))}
            </div>
          ))}
        </Panel>
        <div className="scroll-fino min-h-0 space-y-3 overflow-auto md:col-span-2 xl:col-span-1">
          <Panel titulo="Análisis">
            <ul className="space-y-2 text-[13px] leading-5 text-ink-2">
              {rep.analisis.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </Panel>
          <Panel titulo="AFP frente a fondo indexado">
            <table className="w-full text-[12px]">
              <thead>
                <tr className="text-right text-ink-3">
                  <td />
                  <th scope="col" className="pb-2 pl-2 font-normal">AFP</th>
                  <th scope="col" className="pb-2 pl-2 font-normal">Indexado</th>
                </tr>
              </thead>
              <tbody>
                {rep.indexado.filas.map((d) => (
                  <tr key={d.concepto} className="border-t border-line">
                    <th scope="row" className="py-2 text-left font-normal text-ink-2">{d.concepto}</th>
                    <td className="num py-2 pl-2 text-right whitespace-nowrap">{soles(d.afp)}</td>
                    <td className="num py-2 pl-2 text-right whitespace-nowrap">{soles(d.indexado)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="mt-2 space-y-1 text-[12px] leading-4 text-ink-3">
              {rep.indexado.notas.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </Panel>
          <Panel titulo="Comparación de escenarios">
            {rep.comparacion.length === 0 ? (
              <p className="text-[13px] leading-5 text-ink-3">
                Este reporte trata solo de su caso. Para incluir otros, márquelos en{" "}
                <Link href="/escenarios" className="text-accent underline underline-offset-2">
                  Escenarios
                </Link>
              </p>
            ) : (
          <table className="w-full text-[12px]">
            <thead>
              <tr className="text-right text-ink-3">
                <td />
                {rep.comparacion.map((c) => (
                  <th key={c.nombre} scope="col" className={`pb-2 pl-2 font-normal ${c.nombre === nombre ? "text-accent" : ""}`}>
                    {c.nombre}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rep.comparacion[0].valores.map((d, i) => (
                <tr key={d.etiqueta} className="border-t border-line">
                  <th scope="row" className="py-2 text-left font-normal text-ink-2">
                    {d.etiqueta}
                  </th>
                  {rep.comparacion.map((c) => (
                    <td key={c.nombre} className={`num py-2 pl-2 text-right whitespace-nowrap ${c.nombre === nombre ? "font-medium" : ""}`}>
                      {texto(c.valores[i])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
