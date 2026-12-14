"use client";
import katex from "katex";
import { FUENTES } from "@/modelo/parametros";
import { CITAS, Tarjeta } from "./ui";

function F({ tex }: { tex: string }) {
  return <div className="overflow-x-auto py-1 text-[15px]" dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { displayMode: true, throwOnError: false }) }} />;
}

const PASOS: { titulo: string; tex: string; texto: string }[] = [
  {
    titulo: "Acumulación mes a mes",
    tex: String.raw`S_m = S_{m-1}\,(1+r_m) + A_m,\qquad r_m=\left[\frac{(1+r)(1-c)}{1+\pi}\right]^{1/12}-1`,
    texto: "El saldo de cada mes es el anterior más su rentabilidad real neta de comisión (c) e inflación (π), más el aporte del mes.",
  },
  {
    titulo: "Aporte del mes",
    tex: String.raw`A_m = \tau(\text{año},\text{régimen})\cdot B_m + v\cdot W_m`,
    texto: "τ es la tasa obligatoria: 2 % a 5 % como independiente, 10 % del sueldo en planilla y 0 % con dividendos. B es la base y v el porcentaje voluntario sobre el ingreso W.",
  },
  {
    titulo: "Renta vitalicia",
    tex: String.raw`P = \frac{F}{12\,\ddot a_{65}},\qquad \ddot a_x=\sum_{t\ge0}{}_tp_x\,(1+i)^{-t}`,
    texto: "La aseguradora paga una pensión fija de por vida. ä es el valor de 1 sol al año mientras el afiliado vive; tₚₓ es la probabilidad de sobrevivir t años.",
  },
  {
    titulo: "Retiro programado",
    tex: String.raw`P_t = \frac{S_t}{12\,\ddot a_{65+t}},\qquad S_{t+1}=(S_t-12P_t)(1+i)`,
    texto: "El fondo sigue siendo del afiliado y la pensión se recalcula cada año: baja poco a poco y lo que sobra al fallecer es herencia.",
  },
  {
    titulo: "Mortalidad",
    tex: String.raw`\mu(x)=A\,e^{Bx},\qquad e_{65}\approx 22.5\ \text{años}`,
    texto: "Ley de Gompertz calibrada para que un hombre de 65 viva en promedio hasta ~87.5, como en las tablas SBS.",
  },
  {
    titulo: "VAN y TIR",
    tex: String.raw`VAN=\sum_t \frac{FC_t}{(1+k)^t},\qquad \sum_t \frac{FC_t}{(1+TIR)^t}=0`,
    texto: "FC son los aportes (negativos) y los cobros (positivos) de cada año, en soles reales. k es la tasa de descuento.",
  },
  {
    titulo: "Monte Carlo",
    tex: String.raw`\ln(1+R_t)\sim\mathcal N\!\left(\ln(1+\bar r)-\tfrac{\sigma^2}{2},\ \sigma^2\right)`,
    texto: "Cada año se sortea la rentabilidad. Se repite 1 500 veces y se leen los percentiles 10, 50 y 90.",
  },
];

export function Metodologia() {
  return (
    <div className="space-y-12">
      <div className="grid gap-6 lg:grid-cols-2">
        {(["ley", "supuesto"] as const).map((grupo) => (
          <div key={grupo}>
            <h3 className="mb-3 text-[14px] font-medium text-ink">{grupo === "ley" ? "Lo que fija la ley o un dato oficial" : "Supuestos del trabajo"}</h3>
            <div className="rounded-xl border border-line bg-surface">
              {Object.entries(FUENTES)
                .filter(([, f]) => (grupo === "ley" ? f.tipo !== "supuesto" : f.tipo === "supuesto"))
                .map(([k, f]) => (
                  <div key={k} className="grid grid-cols-[150px_1fr] gap-4 border-b border-line px-4 py-3 last:border-0">
                    <span className={`font-mono text-[11px] leading-[18px] ${grupo === "ley" ? "text-accent" : "text-ink-3"}`}>{CITAS[k]}</span>
                    <span className="text-[13px] leading-[20px] text-ink-2">
                      {f.texto}
                      {f.url && (
                        <a href={f.url} target="_blank" rel="noreferrer" className="ml-1 text-accent underline underline-offset-2">
                          fuente
                        </a>
                      )}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>

      <div>
        <h3 className="mb-3 text-[14px] font-medium text-ink">Fórmulas</h3>
        <div className="grid gap-4 md:grid-cols-2">
          {PASOS.map((p) => (
            <Tarjeta key={p.titulo} titulo={p.titulo}>
              <F tex={p.tex} />
              <p className="mt-2 text-[13px] leading-[20px] text-ink-2">{p.texto}</p>
            </Tarjeta>
          ))}
        </div>
      </div>

      <div className="max-w-3xl">
        <h3 className="mb-2 text-[14px] font-medium text-ink">Limitaciones</h3>
        <p className="text-[13px] leading-[20px] text-ink-2">
          El retiro programado y la renta vitalicia usan una mortalidad aproximada (Gompertz) y no la tabla SBS exacta. No se incluyen el aporte por consumo de la Ley
          32123, cuyo porcentaje aún no está reglamentado para el afiliado, la pensión de sobrevivencia para familiares ni los impuestos. La comisión, la rentabilidad
          esperada y la inflación se suponen constantes.
        </p>
      </div>
    </div>
  );
}
