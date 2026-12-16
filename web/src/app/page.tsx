"use client";
import { useState } from "react";
import { Controles } from "@/components/Controles";
import { GraficoFondo, GraficoIngresos, GraficoPension, Leyenda, LineaDeVida } from "@/components/Graficos";
import { useSim } from "@/components/SimProvider";
import { TablaAnual } from "@/components/TablaAnual";
import { Animado, Indicador, Info, miles, Opciones, pct, Pestanas, soles } from "@/components/ui";

type Vista = "fondo" | "ingresos" | "pension" | "tabla";

function Indicadores() {
  const { s, r } = useSim();
  const es95 = s.modalidad === "retiro-95";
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
            `${pct(r.tasaReemplazo, 0)} del último sueldo`
          )
        }
      />
      <Indicador etiqueta={es95 ? "Equivalente anual" : "Pensión anual"} valor={<Animado valor={r.pensionAnual} formato={soles} />} detalle={`12 pagos, desde los ${s.edadJubilacion}`} />
      <Indicador etiqueta={`Fondo a los ${s.edadJubilacion}`} valor={<Animado valor={r.fondoJubilacion} formato={soles} />} detalle={`${miles(r.fondoJubilacionNominal)} en soles de ${r.anioJubilacion}`} />
      <Indicador etiqueta="Tasa de interés real" valor={<Animado valor={r.tasas.real} formato={(v) => pct(v, 2)} />} detalle={`${pct(r.tasas.efectiva, 2)} con ${pct(s.inflacion, 2)} de inflación`} />
    </div>
  );
}

function Resultados() {
  const { s, r } = useSim();
  const [vista, setVista] = useState<Vista>("fondo");
  return (
    <div className="flex min-h-0 flex-col gap-3 p-4 md:h-full">
      <Indicadores />
      <section className="flex h-[440px] min-h-0 flex-col rounded-xl border border-line bg-surface md:h-auto md:flex-1">
        <Pestanas<Vista>
          aria="Resultados"
          valor={vista}
          onChange={setVista}
          opciones={[
            { valor: "fondo", texto: "Fondo" },
            { valor: "ingresos", texto: "Ingresos" },
            { valor: "pension", texto: "Pensión" },
            { valor: "tabla", texto: "Tabla anual" },
          ]}
        >
          <span className="hidden text-[12px] whitespace-nowrap text-ink-3 lg:inline">En soles de hoy</span>
        </Pestanas>
        {vista === "tabla" ? (
          <TablaAnual />
        ) : (
          <div role="tabpanel" className="flex min-h-0 flex-1 flex-col gap-2 p-4">
            {vista === "fondo" && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Leyenda items={[{ nombre: `Aportes ${miles(r.totalAportado + s.saldoInicial)}`, color: "var(--neutral-1)" }, { nombre: `Intereses ${miles(r.fondoJubilacion - r.totalAportado - s.saldoInicial)}`, color: "var(--accent)" }]} />
                  <span className="text-[12px] text-ink-3">Edad en el eje horizontal</span>
                </div>
                <div className="min-h-0 flex-1">
                  <GraficoFondo r={r} s={s} />
                </div>
                <LineaDeVida r={r} s={s} />
              </>
            )}
            {vista === "ingresos" && (
              <>
                <span className="text-[12px] text-ink-2">Ingreso mensual de cada año. Los espacios vacíos son años sin aportar</span>
                <div className="min-h-0 flex-1">
                  <GraficoIngresos r={r} />
                </div>
              </>
            )}
            {vista === "pension" && (
              <>
                <span className="text-[12px] text-ink-2">
                  Cobraría {miles(r.totalCobrado)} hasta los {s.edadMuerte}
                  {r.herencia > 0 && ` y dejaría ${miles(r.herencia)} de herencia`}
                </span>
                <div className="min-h-0 flex-1">
                  <GraficoPension r={r} minima={s.pensionMinima} modalidad={s.modalidad} />
                </div>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default function Simulador() {
  const [movil, setMovil] = useState<"datos" | "resultados">("datos");
  return (
    <div className="md:grid md:h-full md:grid-cols-[320px_minmax(0,1fr)]">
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
      <div className={`min-h-0 min-w-0 md:block ${movil === "resultados" ? "" : "hidden"}`}>
        <Resultados />
      </div>
    </div>
  );
}
