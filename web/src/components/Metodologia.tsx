"use client";
import katex from "katex";
import { FUENTES } from "@/modelo/parametros";
import { Tarjeta } from "./ui";

function F({ tex }: { tex: string }) {
  return <div className="overflow-x-auto py-1 text-[15px]" dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { displayMode: true, throwOnError: false }) }} />;
}

const PASOS: { titulo: string; tex: string; texto: string }[] = [
  {
    titulo: "1. Acumulación (mes a mes)",
    tex: String.raw`S_m = S_{m-1}\,(1+r_m) + A_m,\qquad r_m=\left[\frac{(1+r)(1-c)}{1+\pi}\right]^{1/12}-1`,
    texto: "El saldo de cada mes es el anterior más su rentabilidad real neta de comisión (c) e inflación (π), más el aporte del mes.",
  },
  {
    titulo: "2. Aporte del mes",
    tex: String.raw`A_m = \tau(\text{año},\text{régimen})\cdot B_m + v\cdot W_m`,
    texto: "τ es la tasa obligatoria: 2–5 % como independiente, 10 % del sueldo en planilla y 0 % si cobras dividendos. B es la base y v el % voluntario sobre el ingreso W.",
  },
  {
    titulo: "3. Renta vitalicia",
    tex: String.raw`P = \frac{F}{12\,\ddot a_{65}},\qquad \ddot a_x=\sum_{t\ge0}{}_tp_x\,(1+i)^{-t}`,
    texto: "La aseguradora paga una pensión fija de por vida. ä es el valor de 1 sol al año mientras sigas vivo (tₚₓ = probabilidad de sobrevivir t años).",
  },
  {
    titulo: "4. Retiro programado",
    tex: String.raw`P_t = \frac{S_t}{12\,\ddot a_{65+t}},\qquad S_{t+1}=(S_t-12P_t)(1+i)`,
    texto: "El fondo sigue siendo tuyo y la pensión se recalcula cada año: baja poco a poco y lo que sobra al morir es herencia.",
  },
  {
    titulo: "5. Mortalidad",
    tex: String.raw`\mu(x)=A\,e^{Bx},\qquad e_{65}\approx 22.5\ \text{años}`,
    texto: "Ley de Gompertz calibrada para que un hombre de 65 viva en promedio hasta ~87.5, como en las tablas SBS.",
  },
  {
    titulo: "6. Evaluación como proyecto",
    tex: String.raw`VAN=\sum_t \frac{FC_t}{(1+k)^t},\qquad \sum_t \frac{FC_t}{(1+TIR)^t}=0`,
    texto: "FC son los aportes (negativos) y los cobros (positivos) de cada año, en soles reales. k es la tasa de descuento.",
  },
  {
    titulo: "7. Monte Carlo",
    tex: String.raw`\ln(1+R_t)\sim\mathcal N\!\left(\ln(1+\bar r)-\tfrac{\sigma^2}{2},\ \sigma^2\right)`,
    texto: "Cada año se sortea la rentabilidad. Se repite 1,500 veces y se leen los percentiles 10, 50 y 90.",
  },
];

export function Metodologia() {
  return (
    <div className="space-y-8">
      <div className="grid gap-4 md:grid-cols-2">
        {PASOS.map((p) => (
          <Tarjeta key={p.titulo} titulo={p.titulo}>
            <F tex={p.tex} />
            <p className="text-[12px] leading-relaxed text-ink-2">{p.texto}</p>
          </Tarjeta>
        ))}
      </div>
      <div>
        <h3 className="mb-3 font-serif text-xl">Fuentes de cada valor</h3>
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full text-[12px]">
            <tbody>
              {Object.entries(FUENTES).map(([k, f]) => (
                <tr key={k} className="border-b border-line last:border-0">
                  <td className="w-24 p-3 align-top">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] ${f.tipo === "supuesto" ? "bg-paper text-ink-2" : "bg-accent/10 text-accent"}`}>
                      {f.tipo === "norma" ? "Norma" : f.tipo === "dato" ? "Dato" : "Supuesto"}
                    </span>
                  </td>
                  <td className="p-3 text-ink-2">
                    {f.texto}{" "}
                    {f.url && (
                      <a href={f.url} target="_blank" rel="noreferrer" className="text-s1 underline underline-offset-2">
                        enlace
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="rounded-xl border border-line bg-surface p-5 text-[12px] leading-relaxed text-ink-2">
        <strong className="text-ink">Limitaciones.</strong> El retiro programado y la renta vitalicia se calculan con una mortalidad aproximada (Gompertz), no con la
        tabla SBS exacta. No incluye el aporte por consumo de la Ley 32123 (su porcentaje aún no está reglamentado para el afiliado), ni la pensión de sobrevivencia
        para familiares, ni impuestos. La comisión, la rentabilidad y la inflación se suponen constantes en su valor esperado.
      </div>
    </div>
  );
}
