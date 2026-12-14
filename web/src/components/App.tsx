"use client";
import { useEffect, useMemo, useState } from "react";
import { DEFAULTS, Supuestos } from "@/modelo/parametros";
import { simular } from "@/modelo/motor";
import { montecarlo, ResultadoMC } from "@/modelo/montecarlo";
import { percentilMuerte, supervivencia } from "@/modelo/mortalidad";
import { Controles } from "./Controles";
import { GraficoAbanico, GraficoFlujos, GraficoFondo, GraficoPension, Histograma } from "./Graficos";
import { Comparador } from "./Comparador";
import { Optimizador } from "./Optimizador";
import { Metodologia } from "./Metodologia";
import { Fuente, Kpi, Seccion, Tarjeta, miles, pct, soles } from "./ui";

const NAV = [
  ["simulador", "Simulador"],
  ["comparar", "Comparar"],
  ["conviene", "¿Cuál me conviene?"],
  ["riesgo", "Riesgo"],
  ["proyecto", "Evaluación"],
  ["metodo", "Método y fuentes"],
] as const;

function leerHash(): Supuestos | null {
  try {
    const h = window.location.hash.slice(1);
    if (!h.startsWith("s=")) return null;
    return { ...DEFAULTS, ...JSON.parse(decodeURIComponent(atob(h.slice(2)))) };
  } catch {
    return null;
  }
}

export default function App() {
  const [s, setS] = useState<Supuestos>(DEFAULTS);
  const set = (p: Partial<Supuestos>) => setS((v) => ({ ...v, ...p }));
  const r = useMemo(() => simular(s), [s]);
  const [mc, setMc] = useState<ResultadoMC | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    const h = leerHash();
    if (h) setS(h);
  }, []);

  // Monte Carlo con un pequeño retraso para no bloquear al mover los controles.
  useEffect(() => {
    const t = setTimeout(() => setMc(montecarlo(s, 1500)), 350);
    return () => clearTimeout(t);
  }, [s]);

  const compartir = () => {
    const url = `${location.origin}${location.pathname}#s=${btoa(encodeURIComponent(JSON.stringify(s)))}`;
    history.replaceState(null, "", url);
    navigator.clipboard?.writeText(url);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1800);
  };

  const exportarCSV = () => {
    const enc = "Año,Edad,Ingreso mensual,Régimen,Fondo,Aporte obligatorio,Aporte voluntario,Rentabilidad,Saldo (S/ 2027),Saldo nominal";
    const filas = r.filas.map((f) =>
      [f.anio, f.edad, f.ingreso.toFixed(0), f.regimen, f.fondo, f.aporteObligatorio.toFixed(0), f.aporteVoluntario.toFixed(0), f.rentabilidad.toFixed(0), f.saldo.toFixed(0), f.saldoNominal.toFixed(0)].join(","),
    );
    const jub = r.jubilacion.map((j) => `${j.anio},${j.edad},,jubilado,,,,,${j.saldo.toFixed(0)},pensión ${j.pensionMensual.toFixed(0)}`);
    const blob = new Blob(["﻿" + [enc, ...filas, ...jub].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "simulacion-afp.csv";
    a.click();
  };

  const es95 = s.modalidad === "retiro-95";
  const probVivir = supervivencia(s.edadJubilacion, s.edadMuerte - s.edadJubilacion);
  const anios = s.edadMuerte - s.edadJubilacion;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center gap-5 overflow-x-auto px-5 py-3 text-[13px]">
          <a href="#inicio" className="shrink-0 font-serif text-[15px] text-ink">
            Mi pensión AFP
          </a>
          {NAV.map(([id, t]) => (
            <a key={id} href={`#${id}`} className="shrink-0 text-ink-2 hover:text-ink">
              {t}
            </a>
          ))}
        </nav>
      </header>

      {/* ---------- Hero ---------- */}
      <section id="inicio" className="mx-auto max-w-6xl px-5 pb-6 pt-16">
        <p className="font-mono text-[11px] text-ink-3">FORMULACIÓN, EVALUACIÓN Y GESTIÓN DE PROYECTOS · UNMSM · 2026</p>
        <h1 className="mt-3 max-w-4xl font-serif text-4xl leading-[1.1] text-ink md:text-6xl">
          Soy independiente y la ley me obliga a aportar. ¿Cuánto me pagará la AFP?
        </h1>
        <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-ink-2">
          Tengo 23 años, soy ingeniero de software y emito recibos por honorarios. Desde 2028, el reglamento de la Ley 32123 obliga a los
          independientes a aportar entre 2 % y 5 % de lo que facturan
          <Fuente id="aporteIndependiente" />. Este simulador proyecta mi fondo hasta los {s.edadJubilacion} años y lo que cobraría hasta los{" "}
          {s.edadMuerte}. Mueve cualquier decisión y mira qué pasa.
        </p>
        <div className="mt-10 grid gap-6 rounded-2xl border border-line bg-surface p-6 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi grande etiqueta={es95 ? "Pago único al jubilarme" : "Pensión mensual al jubilarme"} valor={soles(es95 ? r.pagoUnico : r.pensionMensual)} nota={es95 ? `≈ ${soles(r.pensionMensual)}/mes si lo gasto parejo` : `${pct(r.tasaReemplazo, 0)} de mi último ingreso`} />
          <Kpi grande etiqueta={`Total cobrado hasta los ${s.edadMuerte}`} valor={miles(r.totalCobrado)} nota={r.herencia > 0 ? `+ ${miles(r.herencia)} de herencia` : undefined} />
          <Kpi grande etiqueta="Fondo a los 65" valor={miles(r.fondoJubilacion)} nota={`${miles(r.fondoJubilacionNominal)} en soles de ${r.anioJubilacion}`} />
          <Kpi grande etiqueta="Rentabilidad del 'proyecto' (TIR real)" valor={r.evaluacion.tir === null ? "—" : pct(r.evaluacion.tir)} nota={`VAN ${miles(r.evaluacion.van)} al ${pct(s.tasaDescuento, 0)}`} />
        </div>
        <p className="mt-3 text-[11px] text-ink-3">Todos los montos están en soles de 2027 (descontada la inflación), salvo que se indique lo contrario.</p>
      </section>

      {/* ---------- Simulador ---------- */}
      <Seccion id="simulador" numero="01" titulo="Simulador" bajada="Cada control cambia todo el análisis de abajo. El ícono (i) muestra de dónde sale cada valor.">
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <aside className="h-fit rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-16 lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto lg:overflow-x-hidden">
            <Controles s={s} set={set} />
          </aside>
          <div className="space-y-6">
            <Tarjeta titulo="Cómo crece mi fondo (S/ de 2027)">
              <GraficoFondo r={r} />
              <p className="mt-2 text-[12px] text-ink-2">
                Aporto {miles(r.totalAportado)} en total y la rentabilidad compuesta agrega{" "}
                <strong className="text-ink">{miles(r.fondoJubilacion - r.totalAportado)}</strong> ({pct(1 - r.totalAportado / Math.max(r.fondoJubilacion, 1), 0)} del fondo).{" "}
                {r.mesesAporte} meses con aporte.
              </p>
            </Tarjeta>
            <div className="grid gap-6 md:grid-cols-[1fr_260px]">
              <Tarjeta titulo={es95 ? "Si gasto el 95.5 % en cuotas iguales" : "Mi pensión año a año"}>
                <GraficoPension r={r} minima={s.pensionMinima} modalidad={s.modalidad} />
              </Tarjeta>
              <Tarjeta titulo="Lo que dice la mortalidad">
                <div className="space-y-4">
                  <Kpi etiqueta={`Probabilidad de llegar a los ${s.edadMuerte}`} valor={pct(probVivir, 0)} fuente="mortalidad" />
                  <div className="text-[12px] leading-relaxed text-ink-2">
                    De cada 10 hombres que llegan a los {s.edadJubilacion}: la mitad vive más de{" "}
                    <strong className="text-ink">{Math.round(percentilMuerte(s.edadJubilacion, 0.5))}</strong> años, y 1 de cada 10 pasa los{" "}
                    <strong className="text-ink">{Math.round(percentilMuerte(s.edadJubilacion, 0.9))}</strong>.
                  </div>
                  <div className="text-[12px] text-ink-2">
                    {r.accedePensionMinima ? (
                      <>✓ Con {r.mesesAporte} aportes accedo a la pensión mínima de {soles(s.pensionMinima)}{es95 ? ", pero la pierdo si retiro el 95.5 %" : ""}.</>
                    ) : (
                      <>✗ No llego a 240 aportes: no tengo pensión mínima garantizada.</>
                    )}
                    <Fuente id="pensionMinima" />
                  </div>
                </div>
              </Tarjeta>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={compartir} className="rounded-lg bg-accent px-3 py-1.5 text-[12px] text-white hover:opacity-90">
                {copiado ? "¡Enlace copiado!" : "Compartir este escenario"}
              </button>
              <button onClick={exportarCSV} className="rounded-lg border border-line bg-surface px-3 py-1.5 text-[12px] text-ink-2 hover:border-ink-3">
                Descargar tabla (CSV)
              </button>
            </div>
          </div>
        </div>
      </Seccion>

      <Seccion id="comparar" numero="02" titulo="Comparar estrategias" bajada="Guarda el escenario actual y compáralo con hasta otros tres. Los colores siguen a cada estrategia.">
        <Comparador s={s} onCargar={setS} />
      </Seccion>

      <Seccion
        id="conviene"
        numero="03"
        titulo="¿Cuál me conviene?"
        bajada="Pruebo 432 combinaciones de decisiones (empresario, aporte voluntario, fondo, modalidad, edad de jubilación) con los supuestos de mercado actuales y las ordeno según lo que más te importe."
      >
        <Optimizador s={s} onCargar={(n) => { setS(n); document.getElementById("simulador")?.scrollIntoView(); }} />
      </Seccion>

      <Seccion
        id="riesgo"
        numero="04"
        titulo="El riesgo: 1,500 vidas posibles"
        bajada={<>La rentabilidad no es la misma cada año. Simulo 1,500 trayectorias de mercado al azar (Monte Carlo) con la volatilidad de cada fondo<Fuente id="volatilidad" />.</>}
      >
        {mc ? (
          <div className="space-y-6">
            <div className="grid gap-6 rounded-xl border border-line bg-surface p-5 sm:grid-cols-4">
              <Kpi etiqueta="Pensión en un mal escenario (P10)" valor={soles(mc.pension.p10)} />
              <Kpi etiqueta="Pensión típica (mediana)" valor={soles(mc.pension.p50)} />
              <Kpi etiqueta="Pensión en un buen escenario (P90)" valor={soles(mc.pension.p90)} />
              <Kpi etiqueta={`Probabilidad de superar ${soles(s.pensionMinima)}`} valor={pct(mc.probSobreMinima, 0)} />
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <Tarjeta titulo="Rango del fondo según la edad">
                <GraficoAbanico mc={mc} anioNacimiento={s.anioNacimiento} />
              </Tarjeta>
              <Tarjeta titulo="Distribución de la pensión inicial">
                <Histograma mc={mc} minima={s.pensionMinima} />
                <p className="mt-2 text-[11px] text-ink-3">Cada barra cuenta cuántas de las {mc.n} simulaciones terminan en ese rango. Las rentabilidades son simuladas.</p>
              </Tarjeta>
            </div>
          </div>
        ) : (
          <div className="text-ink-3">Simulando…</div>
        )}
      </Seccion>

      <Seccion
        id="proyecto"
        numero="05"
        titulo="La AFP evaluada como proyecto"
        bajada="Mis aportes son la inversión y mis pensiones son el retorno. Con eso calculo el VAN, la TIR y en qué momento recupero lo que puse, y lo comparo con invertir lo mismo por mi cuenta."
      >
        <div className="space-y-6">
          <div className="grid gap-6 rounded-xl border border-line bg-surface p-5 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi etiqueta={`VAN (tasa ${pct(s.tasaDescuento, 1)})`} valor={miles(r.evaluacion.van)} fuente="descuento" nota={r.evaluacion.van >= 0 ? "Conviene frente a la tasa de descuento" : "No alcanza la tasa de descuento"} />
            <Kpi etiqueta="TIR real" valor={r.evaluacion.tir === null ? "—" : pct(r.evaluacion.tir, 2)} nota="Rentabilidad anual implícita de mis aportes" />
            <Kpi etiqueta="Recupero lo aportado a los" valor={r.evaluacion.edadRecuperacion ? `${r.evaluacion.edadRecuperacion} años` : "Nunca"} nota="Suma simple, sin descontar" />
            <Kpi
              etiqueta="Si lo invirtiera por mi cuenta"
              valor={`${soles(r.evaluacion.benchmarkPension)}/mes`}
              fuente="benchmark"
              nota={`vs. ${soles(r.pensionMensual)} en la AFP · VAN ${miles(r.evaluacion.benchmarkVan)}`}
            />
          </div>
          <Tarjeta titulo="Flujo de caja de mi 'proyecto AFP' (S/ de 2027)">
            <GraficoFlujos r={r} anioNacimiento={s.anioNacimiento} />
            <p className="mt-2 text-[12px] text-ink-2">
              Se cobra durante {anios} años (hasta los {s.edadMuerte}).{" "}
              {r.herencia > 0 && <>El saldo que queda al morir ({miles(r.herencia)}) se cuenta como herencia en el último año.</>} La alternativa de invertir por
              mi cuenta no tiene comisión, pero tampoco seguro de invalidez, pensión mínima ni disciplina forzada.
            </p>
          </Tarjeta>
        </div>
      </Seccion>

      <Seccion id="metodo" numero="06" titulo="Método y fuentes">
        <Metodologia />
      </Seccion>

      <footer className="border-t border-line py-8 text-center text-[12px] text-ink-3">
        Trabajo académico, sin fines de asesoría financiera. Modelo determinístico y estocástico simplificado; ver las limitaciones en el informe.
      </footer>
    </>
  );
}
