"use client";
import { useMemo, useState } from "react";
import { CircleCheck, Lightbulb, TriangleAlert } from "lucide-react";
import { Indexado } from "@/components/analisis/Indexado";
import { QueConviene } from "@/components/analisis/QueConviene";
import { Riesgo } from "@/components/analisis/Riesgo";
import { VanTir } from "@/components/analisis/VanTir";
import { Controles } from "@/components/Controles";
import { GraficoFondo, GraficoIngresos, GraficoPension, Leyenda, LineaDeVida } from "@/components/Graficos";
import { COLOR_TIPO, NOMBRE_TIPO } from "@/components/etapas";
import { useSim } from "@/components/SimProvider";
import { TablaAnual } from "@/components/TablaAnual";
import { Animado, Indicador, Info, miles, Opciones, pct, Pestanas, soles } from "@/components/ui";
import { diagnosticar, Hallazgo } from "@/modelo/diagnostico";
import { ahorroIndexado, ingresoMensual } from "@/modelo/inversion";

type Seccion = "resultado" | "indexado" | "riesgo" | "van" | "conviene";
type Vista = "fondo" | "ingresos" | "pension" | "tabla";

function Indicadores() {
  const { s, r } = useSim();
  const es95 = s.modalidad === "retiro-95";
  const aparte = ahorroIndexado(s, r);
  const conMinima = r.pensionMensual > r.pensionPropia;
  return (
    <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
      <Indicador
        etiqueta={es95 ? "Equivalente mensual" : "Pensión mensual"}
        principal
        valor={<Animado valor={r.pensionMensual} formato={soles} />}
        detalle={
          es95 ? (
            `Pago único de ${miles(r.pagoUnico)}`
          ) : conMinima ? (
            <span className="inline-flex items-center">
              Mínima legal
              <Info id="pensionMinima">Con su fondo cobraría {soles(r.pensionPropia)} al mes. Como suma 240 aportes o más, la pensión sube a la mínima.</Info>
            </span>
          ) : (
            `${pct(r.tasaReemplazo, 0)} del último ingreso`
          )
        }
      />
      <Indicador etiqueta={es95 ? "Equivalente anual" : "Pensión anual"} valor={<Animado valor={r.pensionAnual} formato={soles} />} detalle={aparte > 0 ? `Más ${soles(ingresoMensual(s, aparte))} al mes de su fondo indexado` : `12 pagos, desde los ${s.edadJubilacion}`} />
      <Indicador etiqueta={`Fondo a los ${s.edadJubilacion}`} valor={<Animado valor={r.fondoJubilacion} formato={soles} />} detalle={`${miles(r.fondoJubilacionNominal)} en soles de ${r.anioJubilacion}`} />
      <Indicador etiqueta="Tasa de interés real" valor={<Animado valor={r.tasas.real} formato={(v) => pct(v, 2)} />} detalle={`${pct(r.tasas.efectiva, 2)} con ${pct(s.inflacion, 2)} de inflación`} />
    </div>
  );
}

const ICONO: Record<Hallazgo["tono"], { I: typeof Lightbulb; clase: string }> = {
  bien: { I: CircleCheck, clase: "text-accent" },
  atencion: { I: TriangleAlert, clase: "text-negative" },
  idea: { I: Lightbulb, clase: "text-ink-2" },
};

function Lectura() {
  const { s, r } = useSim();
  const hallazgos = useMemo(() => diagnosticar(s, r), [s, r]);
  return (
    <section aria-label="Análisis de esta simulación" className="shrink-0 rounded-xl border border-line bg-surface px-4 py-3">
      <ul className="grid gap-x-6 gap-y-2 lg:grid-cols-2">
        {hallazgos.map((h) => {
          const { I, clase } = ICONO[h.tono];
          return (
            <li key={h.texto} className="flex gap-2 text-[12px] leading-[17px] text-ink-2">
              <I size={15} strokeWidth={1.5} aria-hidden className={`mt-px shrink-0 ${clase}`} />
              {h.texto}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Resultado() {
  const { s, r } = useSim();
  const [vista, setVista] = useState<Vista>("fondo");
  const tipos = [...new Set(r.filas.map((f) => f.tipo))];
  const intereses = r.fondoJubilacion - r.totalAportado - s.saldoInicial;
  return (
    <div className="flex min-h-0 flex-col gap-3 md:h-full">
      <section className="flex h-[400px] min-h-0 flex-col gap-2 rounded-xl border border-line bg-surface p-3 md:h-auto md:flex-1">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
          <Opciones<Vista>
            aria="Qué mostrar"
            valor={vista}
            onChange={setVista}
            opciones={[
              { valor: "fondo", texto: "Fondo" },
              { valor: "ingresos", texto: "Ingresos" },
              { valor: "pension", texto: "Pensión" },
              { valor: "tabla", texto: "Tabla anual" },
            ]}
          />
          {vista === "fondo" && <Leyenda items={[{ nombre: `Aportes ${miles(r.totalAportado + s.saldoInicial)}`, color: "var(--neutral-1)" }, { nombre: `Intereses ${miles(intereses)}`, color: "var(--accent)" }]} />}
          {vista === "ingresos" && <Leyenda items={tipos.map((t) => ({ nombre: NOMBRE_TIPO[t], color: COLOR_TIPO[t] }))} />}
          {vista === "pension" && (
            <span className="text-[12px] text-ink-2">
              Cobraría {miles(r.totalCobrado)} hasta los {s.edadMuerte}
              {r.herencia > 0 && ` y dejaría ${miles(r.herencia)} de herencia`}
            </span>
          )}
        </div>
        {vista === "tabla" ? (
          <TablaAnual />
        ) : (
          <>
            <div className="min-h-0 flex-1">
              {vista === "fondo" && <GraficoFondo r={r} s={s} />}
              {vista === "ingresos" && <GraficoIngresos r={r} />}
              {vista === "pension" && <GraficoPension r={r} minima={s.pensionMinima} modalidad={s.modalidad} />}
            </div>
            {vista === "fondo" && <LineaDeVida r={r} s={s} />}
          </>
        )}
      </section>
      {vista !== "tabla" && <Lectura />}
    </div>
  );
}

function Resultados() {
  const { s, cargar } = useSim();
  const [seccion, setSeccion] = useState<Seccion>("resultado");
  return (
    <div className="flex min-h-0 flex-col md:h-full">
      <div className="p-3 pb-0">
        <Indicadores />
      </div>
      <Pestanas<Seccion>
        aria="Análisis de la simulación"
        valor={seccion}
        onChange={setSeccion}
        opciones={[
          { valor: "resultado", texto: "Resultado" },
          { valor: "indexado", texto: "AFP vs. indexado" },
          { valor: "riesgo", texto: "Riesgo" },
          { valor: "van", texto: "VAN y TIR" },
          { valor: "conviene", texto: "Qué conviene" },
        ]}
      >
        <span className="hidden text-[12px] whitespace-nowrap text-ink-3 lg:inline">En soles de hoy</span>
      </Pestanas>
      <div role="tabpanel" className="min-h-0 flex-1 p-3">
        {seccion === "resultado" && <Resultado />}
        {seccion === "indexado" && <Indexado />}
        {seccion === "riesgo" && <Riesgo />}
        {seccion === "van" && <VanTir />}
        {seccion === "conviene" && (
          <QueConviene
            s={s}
            onCargar={(n) => {
              cargar(n);
              setSeccion("resultado");
            }}
          />
        )}
      </div>
    </div>
  );
}

export default function Simulador() {
  const [movil, setMovil] = useState<"datos" | "resultados">("datos");
  return (
    <div className="md:grid md:h-full md:grid-cols-[332px_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)]">
      <h1 className="sr-only">Simulador de fondo y pensión AFP</h1>
      <div className="sticky top-0 z-10 bg-paper px-4 pt-3 pb-1 md:hidden">
        <Opciones
          aria="Vista"
          valor={movil}
          onChange={setMovil}
          opciones={[
            { valor: "datos", texto: "Datos" },
            { valor: "resultados", texto: "Resultados" },
          ]}
        />
      </div>
      <aside aria-label="Datos" className={`min-h-0 border-line bg-surface md:block md:border-r ${movil === "datos" ? "" : "hidden"}`}>
        <Controles />
      </aside>
      <div className={`min-h-0 min-w-0 ${movil === "resultados" ? "" : "max-md:invisible max-md:h-0 max-md:overflow-hidden"}`}>
        <Resultados />
      </div>
    </div>
  );
}
