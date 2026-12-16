"use client";
import { ESTADO } from "@/reporte/datos";
import { NOMBRE_TIPO } from "./etapas";
import { useSim } from "./SimProvider";
import { soles } from "./ui";

/** Año por año: aportes hasta la jubilación y pagos después. */
export function TablaAnual() {
  const { r, s } = useSim();
  const cab = ["Edad", "Trabajo", "Estado", "Ingreso mensual", "Aporte del año", "Interés del año", "Pensión mensual", "Saldo"];
  const n = (x: number) => (x ? soles(x) : "–");
  const td = "num px-3 py-1.5 text-right whitespace-nowrap";
  return (
    <div role="tabpanel" tabIndex={0} aria-label="Tabla anual" className="scroll-fino min-h-0 flex-1 overflow-auto">
      <table className="w-full text-[13px]">
        <thead className="sticky top-0 bg-surface shadow-[0_1px_0_var(--line-2)]">
          <tr className="text-ink-3">
            {cab.map((c, i) => (
              <th key={c} scope="col" className={`px-3 py-2 text-[12px] font-normal whitespace-nowrap ${i < 3 ? "text-left" : "text-right"}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {r.filas.map((f) => (
            <tr key={f.edad} className="border-b border-line hover:bg-paper">
              <td className={`${td} text-left!`}>{f.edad}</td>
              <td className="px-3 py-1.5 whitespace-nowrap text-ink-2">{NOMBRE_TIPO[f.tipo]}</td>
              <td className={`px-3 py-1.5 whitespace-nowrap ${f.estado === "aporta" ? "text-ink-2" : "font-medium text-ink"}`}>{ESTADO[f.estado]}{f.meses > 0 && f.meses < 12 && ` ${f.meses} meses`}</td>
              <td className={td}>{n(f.ingreso)}</td>
              <td className={td}>{n(f.aporteObligatorio + f.aporteVoluntario)}</td>
              <td className={td}>{n(f.rentabilidad)}</td>
              <td className={td}>–</td>
              <td className={`${td} font-medium`}>{soles(f.saldo)}</td>
            </tr>
          ))}
          {r.jubilacion.map((j) => (
            <tr key={j.edad} className="border-b border-line hover:bg-paper">
              <td className={`${td} text-left!`}>{j.edad}</td>
              <td className="px-3 py-1.5 text-accent">Jubilación</td>
              <td className="px-3 py-1.5">–</td>
              <td className={td}>–</td>
              <td className={td}>–</td>
              <td className={td}>–</td>
              <td className={td}>{soles(j.pensionMensual)}</td>
              <td className={`${td} font-medium`}>{s.modalidad === "retiro-programado" ? soles(j.saldo) : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
