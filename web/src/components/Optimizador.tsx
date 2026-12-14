"use client";
import { useEffect, useState } from "react";
import { Supuestos } from "@/modelo/parametros";
import { aplicar, Candidato, NOMBRE_OBJETIVO, Objetivo, optimizar } from "@/modelo/optimizador";
import { Segmentado, miles, pct, soles } from "./ui";

const TXT_EMP = { nunca: "Siempre independiente", sueldo: "Empresario con sueldo", dividendos: "Empresario con dividendos", honorarios: "Empresario con honorarios" };
const TXT_MOD = { "retiro-programado": "Retiro programado", "renta-vitalicia": "Renta vitalicia", "retiro-95": "Retira 95.5 %" };
const txtFondo = (f: Candidato["fondo"]) => (f === "ciclo" ? "Ciclo de vida" : `Fondo ${f}`);

export function Optimizador({ s, onCargar }: { s: Supuestos; onCargar: (s: Supuestos) => void }) {
  const [objetivo, setObjetivo] = useState<Objetivo>("pensionSegura");
  const [lista, setLista] = useState<Candidato[] | null>(null);
  const [calculando, setCalculando] = useState(false);

  useEffect(() => {
    setCalculando(true);
    const t = setTimeout(() => {
      setLista(optimizar(s, objetivo).slice(0, 10));
      setCalculando(false);
    }, 50);
    return () => clearTimeout(t);
  }, [s, objetivo]);

  const valor = (c: Candidato) =>
    objetivo === "pensionSegura" ? soles(c.pensionP10 ?? 0) : objetivo === "eficiencia" ? `${c.eficiencia.toFixed(2)} ×` : objetivo === "van" ? miles(c.van) : objetivo === "tir" ? (c.tir === null ? "—" : pct(c.tir, 2)) : objetivo === "totalCobrado" ? miles(c.totalCobrado) : soles(c.pension);

  return (
    <div className="space-y-4">
      <Segmentado<Objetivo>
        etiqueta="¿Qué quieres maximizar?"
        valor={objetivo}
        onChange={setObjetivo}
        opciones={(Object.keys(NOMBRE_OBJETIVO) as Objetivo[]).map((k) => ({ valor: k, texto: NOMBRE_OBJETIVO[k] }))}
      />
      <p className="text-[12px] text-ink-2">
        {objetivo === "pension" && "Sin mirar el riesgo, gana quien aporta más, elige el fondo más agresivo y se jubila tarde."}
        {objetivo === "pensionSegura" && "Busca la mejor pensión en el escenario malo (percentil 10 de Monte Carlo). Aquí el Fondo 3 deja de ser obvio."}
        {objetivo === "eficiencia" && "Cuántos soles recibes (pensión + herencia) por cada sol aportado. Premia aportar poco pero temprano."}
        {objetivo === "totalCobrado" && "El dinero total que recibes hasta la edad de muerte elegida, sin descontar."}
        {objetivo === "van" && "El valor actual neto de aportes y cobros a tu tasa de descuento: cuánto 'ganas' en soles de hoy."}
        {objetivo === "tir" && "La rentabilidad anual implícita de tus aportes. No depende del monto, sino del tiempo y la modalidad."}
      </p>
      <div className={`overflow-x-auto rounded-xl border border-line bg-surface transition-opacity ${calculando ? "opacity-50" : ""}`}>
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-[12px] text-ink-2">
              <th className="p-3 font-medium">#</th>
              <th className="p-3 font-medium">Vida laboral</th>
              <th className="p-3 font-medium">Voluntario</th>
              <th className="p-3 font-medium">Fondo</th>
              <th className="p-3 font-medium">Al jubilarte</th>
              <th className="p-3 font-medium">Edad</th>
              <th className="p-3 text-right font-medium">{NOMBRE_OBJETIVO[objetivo]}</th>
              <th className="p-3 text-right font-medium">Pensión esperada</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {lista?.map((c, i) => (
              <tr key={i} className={`border-b border-line last:border-0 ${i === 0 ? "bg-paper" : ""}`}>
                <td className="num p-3 text-ink-3">{i + 1}</td>
                <td className="p-3">{TXT_EMP[c.modoEmpresario]}</td>
                <td className="num p-3">{c.voluntario === 0 ? "—" : `+${pct(c.voluntario, 0)}`}</td>
                <td className="p-3">{txtFondo(c.fondo)}</td>
                <td className="p-3">{TXT_MOD[c.modalidad]}</td>
                <td className="num p-3">{c.edadJubilacion}</td>
                <td className="num p-3 text-right font-medium">{valor(c)}</td>
                <td className="num p-3 text-right text-ink-2">{soles(c.pension)}</td>
                <td className="p-3 text-right">
                  <button onClick={() => onCargar(aplicar(s, c))} className="whitespace-nowrap text-[12px] text-s1 hover:underline">
                    Probar →
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-ink-3">
        Combinaciones: vida laboral (3) × voluntario 0/2/5/10 % (4) × fondo (4) × modalidad (3) × edad de jubilación 65/67/70 (3) = 432. Si eliges empresario, se
        usa la edad y el sueldo del simulador (35 años por defecto).
      </p>
    </div>
  );
}
