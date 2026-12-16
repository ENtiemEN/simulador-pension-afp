"use client";
import { useState } from "react";
import katex from "katex";
import { FUENTES } from "@/modelo/parametros";
import { Panel, Pestanas } from "./ui";

function F({ tex }: { tex: string }) {
  return <div className="overflow-x-auto py-1 text-[15px]" dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { displayMode: true, throwOnError: false }) }} />;
}

const PASOS: { titulo: string; tex: string; texto: string }[] = [
  {
    titulo: "Tasa real: diferencia simple",
    tex: String.raw`r = i - \pi`,
    texto: "Es el método inicial: tasa de interés menos inflación. Con 7 % y 2 % da 5.00 %.",
  },
  {
    titulo: "Tasa real: Fisher",
    tex: String.raw`r = \frac{1+i}{1+\pi}-1`,
    texto: "La fórmula exacta, que se elige en la pestaña Tasas. Con 7 % y 2 % da 4.90 %: la resta sobrestima un poco el fondo.",
  },
  {
    titulo: "Tasa nominal a efectiva",
    tex: String.raw`i=\left(1+\frac{j}{12}\right)^{12}-1`,
    texto: "Solo si la tasa se ingresa como nominal anual (j) con capitalización mensual. La inflación se resta de la efectiva.",
  },
  {
    titulo: "Acumulación mes a mes",
    tex: String.raw`S_m = S_{m-1}(1+r_m) + A_m,\quad r_m=\left[(1+r)(1-c)\right]^{1/12}-1`,
    texto: "El saldo anterior gana la tasa real, descontada la comisión (c), y se suma el aporte del mes. En una laguna el aporte es cero, pero el saldo sigue ganando.",
  },
  {
    titulo: "Ingreso y aporte",
    tex: String.raw`W_x = W_0(1+g)^{\lfloor (x-x_0)/N\rfloor},\quad A_m=(\tau+v)\,W_x`,
    texto: "El ingreso sube g cada N años desde el inicio o desde el último ascenso. τ es 10 % para dependientes y de 2 % a 5 % para independientes; v es el aporte voluntario.",
  },
  {
    titulo: "Renta vitalicia",
    tex: String.raw`P = \frac{F}{12\,\ddot a_{x}},\qquad \ddot a_x=\sum_{t\ge0}{}_tp_x\,(1+i)^{-t}`,
    texto: "La aseguradora paga una pensión fija de por vida. ä es el valor de 1 sol al año mientras el afiliado vive; tₚₓ es la probabilidad de sobrevivir t años.",
  },
  {
    titulo: "Retiro programado",
    tex: String.raw`P_t = \frac{S_t}{12\,\ddot a_{x+t}},\qquad S_{t+1}=(S_t-12P_t)(1+i)`,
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
    texto: "Cada año se sortea la rentabilidad. Se repite 1,500 veces y se leen los percentiles 10, 50 y 90.",
  },
];

const LIMITACIONES = [
  "La tasa de interés, la inflación y la comisión son constantes en toda la proyección. Solo la pestaña Riesgo hace variar el interés.",
  "La mortalidad es aproximada (Gompertz) y está calibrada para un hombre de 65 años. Una mujer vive más en promedio, así que su pensión sería algo menor.",
  "Un ascenso o aumento no se retrasa por una laguna: el calendario de aumentos sigue corriendo.",
  "La pensión mínima solo se aplica con 240 aportes. No se modelan los montos proporcionales de 120 a 239 aportes.",
  "No se descuentan la prima del seguro (1.37 % del sueldo) ni los impuestos: no salen del fondo.",
  "No se incluyen la pensión de sobrevivencia para familiares, el aporte por consumo de la Ley 32123 ni los retiros extraordinarios.",
  "Para independientes mayores de 55 años el aporte no es obligatorio; el simulador no lo distingue.",
];

type Vista = "formulas" | "fuentes" | "limites";

export function Metodologia() {
  const [v, setV] = useState<Vista>("formulas");
  return (
    <div className="flex flex-col md:h-full">
      <h1 className="sr-only">Metodología</h1>
      <Pestanas<Vista>
        aria="Metodología"
        valor={v}
        onChange={setV}
        opciones={[
          { valor: "formulas", texto: "Fórmulas" },
          { valor: "fuentes", texto: "Fuentes" },
          { valor: "limites", texto: "Limitaciones" },
        ]}
      />
      <div role="tabpanel" tabIndex={0} className="scroll-fino min-h-0 flex-1 overflow-y-auto p-4">
        {v === "formulas" && (
          <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
            {PASOS.map((p) => (
              <Panel key={p.titulo} titulo={p.titulo}>
                <F tex={p.tex} />
                <p className="mt-1 text-[13px] leading-5 text-ink-2">{p.texto}</p>
              </Panel>
            ))}
          </div>
        )}
        {v === "fuentes" && (
          <div className="grid items-start gap-3 lg:grid-cols-2">
            {[true, false].map((oficial) => (
              <Panel key={String(oficial)} titulo={oficial ? "Normas y datos oficiales" : "Supuestos"}>
                {Object.entries(FUENTES)
                  .filter(([, f]) => (f.tipo !== "supuesto") === oficial)
                  .map(([k, f]) => (
                    <p key={k} className="border-t border-line py-2 text-[13px] leading-5 text-ink-2">
                      {f.texto}
                      {f.url && (
                        <a href={f.url} target="_blank" rel="noreferrer" className="ml-1 text-accent underline underline-offset-2">
                          Ver fuente
                        </a>
                      )}
                    </p>
                  ))}
              </Panel>
            ))}
          </div>
        )}
        {v === "limites" && (
          <Panel className="max-w-3xl">
            {LIMITACIONES.map((l) => (
              <p key={l} className="border-b border-line py-2 text-[13px] leading-5 text-ink-2 last:border-0">
                {l}
              </p>
            ))}
          </Panel>
        )}
      </div>
    </div>
  );
}
