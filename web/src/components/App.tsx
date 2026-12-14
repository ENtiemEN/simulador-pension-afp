"use client";
import { useEffect, useMemo, useState } from "react";
import { Check, Download, Link2, Minus } from "lucide-react";
import { DEFAULTS, Supuestos } from "@/modelo/parametros";
import { Resultado, simular } from "@/modelo/motor";
import { montecarlo, ResultadoMC } from "@/modelo/montecarlo";
import { percentilMuerte, supervivencia } from "@/modelo/mortalidad";
import { Controles, PRESETS } from "./Controles";
import { GraficoAbanico, GraficoFlujos, GraficoFondo, GraficoPension, Histograma, Leyenda, LineaDeVida } from "./Graficos";
import { Comparador } from "./Comparador";
import { Optimizador } from "./Optimizador";
import { Metodologia } from "./Metodologia";
import { Animado, Cita, Linea, Seccion, Tarjeta, miles, pct, soles } from "./ui";

const NAV = [
  ["simulador", "Simulación"],
  ["comparar", "Escenarios"],
  ["conviene", "Qué conviene"],
  ["riesgo", "Riesgo"],
  ["proyecto", "VAN y TIR"],
  ["metodo", "Supuestos y fuentes"],
] as const;

const MODALIDAD = { "retiro-programado": "retiro programado", "renta-vitalicia": "renta vitalicia", "retiro-95": "retiro del 95.5 %" };

function leerHash(): Supuestos | null {
  try {
    const h = window.location.hash.slice(1);
    if (!h.startsWith("s=")) return null;
    return { ...DEFAULTS, ...JSON.parse(decodeURIComponent(atob(h.slice(2)))) };
  } catch {
    return null;
  }
}

/* ---------- Momento 1: estado de cuenta proyectado ---------- */
function EstadoCuenta({ s, r }: { s: Supuestos; r: Resultado }) {
  const es95 = s.modalidad === "retiro-95";
  const voluntario = r.totalAportado - r.totalAportadoObligatorio;
  return (
    <div className="relative rounded-[4px] border border-line bg-surface px-8 pb-8 pt-7 shadow-[0_1px_2px_rgba(31,27,22,0.04),0_16px_40px_rgba(31,27,22,0.08)]">
      <div className="flex items-start justify-between gap-4 border-b border-ink pb-4">
        <div>
          <div className="font-serif text-[22px] leading-tight text-ink">Estado de cuenta proyectado</div>
          <div className="mt-1 text-[12px] text-ink-3">Afiliado independiente · nacido en 2003 · {MODALIDAD[s.modalidad]}</div>
        </div>
        <div className="text-right font-mono text-[11px] leading-4 text-ink-3">
          <div>al {r.anioJubilacion}</div>
          <div>S/ de 2027</div>
        </div>
      </div>

      <div className="mt-2">
        <Linea etiqueta="Aportes obligatorios" valor={<Animado valor={r.totalAportadoObligatorio} formato={soles} />} cita="aporteIndependiente" />
        <Linea etiqueta="Aportes voluntarios" valor={voluntario > 0 ? <Animado valor={voluntario} formato={soles} /> : "—"} />
        <Linea etiqueta="Rentabilidad neta de comisión" valor={<Animado valor={r.fondoJubilacion - r.totalAportado} formato={soles} />} cita="comision" />
        <div className="flex items-baseline justify-between border-t border-ink pt-3">
          <span className="text-[13px] font-medium text-ink">Fondo a los {s.edadJubilacion}</span>
          <span className="num font-mono text-[15px] font-medium text-ink">
            <Animado valor={r.fondoJubilacion} formato={soles} />
          </span>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-[1fr_auto] items-end gap-4">
        <div>
          <div className="text-[13px] text-ink-2">{es95 ? "Pago único al jubilarme" : "Pensión mensual al jubilarme"}</div>
          <div className="num mt-1 font-serif text-[56px] leading-none tracking-[-0.02em] text-accent">
            <Animado valor={es95 ? r.pagoUnico : r.pensionMensual} formato={soles} />
          </div>
          <div className="mt-2 text-[12px] text-ink-3">
            {es95 ? `equivale a ${soles(r.pensionMensual)} al mes hasta los ${s.edadMuerte}` : `${pct(r.tasaReemplazo, 0)} de mi último ingreso de ${soles(r.ultimoIngreso)}`}
          </div>
        </div>
        <div aria-hidden className="mb-1 flex h-[76px] w-[76px] -rotate-6 flex-col items-center justify-center rounded-full border-[1.5px] border-accent/50 text-center font-mono text-[9px] leading-[11px] text-accent/70">
          <span>LEY</span>
          <span className="text-[13px] leading-4">32123</span>
          <span>PROYECCIÓN</span>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-4">
        <div>
          <div className="text-[12px] text-ink-3">Cobro hasta los {s.edadMuerte}</div>
          <div className="num mt-0.5 font-mono text-[13px] text-ink">{miles(r.totalCobrado)}</div>
        </div>
        <div>
          <div className="text-[12px] text-ink-3">Herencia</div>
          <div className="num mt-0.5 font-mono text-[13px] text-ink">{r.herencia > 0 ? miles(r.herencia) : "—"}</div>
        </div>
        <div>
          <div className="text-[12px] text-ink-3">TIR real</div>
          <div className="num mt-0.5 font-mono text-[13px] text-ink">{r.evaluacion.tir === null ? "—" : pct(r.evaluacion.tir, 1)}</div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [s, setS] = useState<Supuestos>(DEFAULTS);
  const [preset, setPreset] = useState<string | null>(PRESETS[0].nombre);
  const set = (p: Partial<Supuestos>) => setS((v) => ({ ...v, ...p }));
  const cargar = (n: Supuestos) => {
    setS(n);
    setPreset(null);
  };
  const r = useMemo(() => simular(s), [s]);
  const [mc, setMc] = useState<ResultadoMC | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    const h = leerHash();
    if (h) cargar(h);
  }, []);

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
  const anios = s.edadMuerte - s.edadJubilacion;
  const primerIngreso = s.etapas[0]?.monto ?? 0;
  const maxIngreso = Math.max(...s.etapas.map((e) => e.monto));
  const fondoTxt = s.fondo === "ciclo" ? "ciclo de vida" : `fondo ${s.fondo}`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-sm">
        <nav className="mx-auto flex h-14 max-w-[1280px] items-center gap-6 overflow-x-auto px-6 md:px-8">
          <a href="#inicio" className="shrink-0 text-[15px] font-medium text-ink">
            Mi pensión AFP
          </a>
          <div className="flex gap-5 text-[13px]">
            {NAV.map(([id, t]) => (
              <a key={id} href={`#${id}`} className="shrink-0 text-ink-2 transition-colors duration-150 hover:text-ink">
                {t}
              </a>
            ))}
          </div>
        </nav>
      </header>

      {/* ---------- Hero: titular + supuestos + estado de cuenta ---------- */}
      <section id="inicio" className="mx-auto grid max-w-[1280px] items-center gap-12 px-6 py-16 md:px-8 lg:min-h-[calc(100vh-56px)] lg:grid-cols-[1fr_520px] lg:py-12">
        <div className="entrar">
          <div className="text-[13px] text-ink-3">Formulación, Evaluación y Gestión de Proyectos · UNMSM · 2026</div>
          <h1 className="mt-4 max-w-xl font-serif text-[44px] leading-[1.05] tracking-[-0.02em] text-ink md:text-[64px] md:tracking-[-0.03em]">
            Lo que la AFP me pagará desde {r.anioJubilacion}
          </h1>
          <p className="mt-5 max-w-lg text-[17px] leading-[28px] text-ink-2">
            Simulación de mi cuenta en el SPP como trabajador independiente, con el aporte obligatorio que fija la Ley 32123 desde 2028.
          </p>

          <div className="mt-8 max-w-lg">
            <div className="mb-1 text-[13px] font-medium text-ink">Supuestos de esta simulación</div>
            <Linea etiqueta="Afiliado" valor="23 años, ingeniero de software" />
            <Linea etiqueta="Aporte obligatorio" valor="2 % → 5 % desde 2034" cita="aporteIndependiente" />
            <Linea etiqueta="Ingreso mensual" valor={`${soles(primerIngreso)} → ${soles(maxIngreso)}`} cita="ingresos" />
            <Linea etiqueta="Fondo y comisión" valor={`${fondoTxt} · ${pct(s.comision, 2)}`} cita="comision" />
            <Linea etiqueta="Jubilación y fallecimiento" valor={`${s.edadJubilacion} y ${s.edadMuerte} años`} cita="mortalidad" />
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#simulador" className="inline-flex h-11 items-center rounded-lg bg-accent px-5 text-[14px] font-medium text-white transition-opacity duration-150 hover:opacity-90 active:scale-[0.98]">
              Cambiar supuestos
            </a>
            <a href="#metodo" className="inline-flex h-11 items-center rounded-lg border border-line-2 bg-surface px-5 text-[14px] text-ink transition-colors duration-150 hover:bg-raised">
              Ver fuentes
            </a>
          </div>
        </div>
        <div className="entrar-2">
          <EstadoCuenta s={s} r={r} />
        </div>
      </section>

      {/* ---------- Simulación ---------- */}
      <Seccion id="simulador" titulo="Simulación" bajada="Supuestos a la izquierda, resultados a la derecha. Montos en soles de 2027, sin el efecto de la inflación.">
        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          <aside className="scroll-fino h-fit rounded-xl border border-line bg-surface px-4 pt-4 pb-3 lg:sticky lg:top-[72px] lg:max-h-[calc(100vh-88px)] lg:overflow-y-auto lg:overflow-x-hidden">
            <Controles s={s} set={set} preset={preset} setPreset={setPreset} />
          </aside>

          <div className="min-w-0 space-y-6">
            <Tarjeta titulo="Crecimiento del fondo" nota={`${r.mesesAporte} meses con aporte`}>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
                <Leyenda items={[{ nombre: "Lo que aporto", color: "var(--neutral-1)" }, { nombre: "Lo que gana el fondo", color: "var(--accent)" }]} />
                <div className="text-right">
                  <div className="num font-serif text-[32px] leading-none text-ink">
                    <Animado valor={r.fondoJubilacion} formato={miles} />
                  </div>
                  <div className="mt-1 text-[12px] text-ink-3">
                    {pct(1 - r.totalAportado / Math.max(r.fondoJubilacion, 1), 0)} viene de la rentabilidad
                  </div>
                </div>
              </div>
              <GraficoFondo r={r} />
              <div className="mt-6">
                <div className="mb-2 text-[12px] text-ink-3">Línea de vida</div>
                <LineaDeVida r={r} s={s} />
              </div>
            </Tarjeta>

            <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
              <Tarjeta titulo={es95 ? "El 95.5 % gastado en cuotas iguales" : "Pensión mensual por edad"} nota={`${anios} años de cobro`}>
                <GraficoPension r={r} minima={s.pensionMinima} modalidad={s.modalidad} />
              </Tarjeta>
              <Tarjeta titulo="Mortalidad">
                <Linea etiqueta={`Probabilidad de llegar a ${s.edadMuerte}`} valor={pct(supervivencia(s.edadJubilacion, s.edadMuerte - s.edadJubilacion), 0)} cita="mortalidad" />
                <Linea etiqueta="Mitad de los hombres de 65 vive hasta" valor={`${Math.round(percentilMuerte(s.edadJubilacion, 0.5))} años`} />
                <Linea etiqueta="1 de cada 10 llega a" valor={`${Math.round(percentilMuerte(s.edadJubilacion, 0.9))} años`} />
                <div className="mt-3 flex items-start gap-2 text-[12px] leading-[18px] text-ink-2">
                  {r.accedePensionMinima && !es95 ? <Check size={16} strokeWidth={1.5} className="mt-px shrink-0 text-accent" /> : <Minus size={16} strokeWidth={1.5} className="mt-px shrink-0 text-ink-3" />}
                  <span>
                    {r.accedePensionMinima
                      ? es95
                        ? `${r.mesesAporte} aportes, pero el retiro del 95.5 % pierde la pensión mínima`
                        : `${r.mesesAporte} aportes: accedo a la pensión mínima de ${soles(s.pensionMinima)}`
                      : "Menos de 240 aportes: sin pensión mínima"}
                    <Cita id="pensionMinima" />
                  </span>
                </div>
              </Tarjeta>
            </div>

            <div className="flex flex-wrap gap-2">
              <button onClick={compartir} className="inline-flex h-9 items-center gap-2 rounded-lg border border-line-2 bg-surface px-3 text-[13px] text-ink transition-colors duration-150 hover:bg-raised">
                {copiado ? <Check size={16} strokeWidth={1.5} className="text-accent" /> : <Link2 size={16} strokeWidth={1.5} className="text-ink-3" />}
                {copiado ? "Enlace copiado" : "Copiar enlace del escenario"}
              </button>
              <button onClick={exportarCSV} className="inline-flex h-9 items-center gap-2 rounded-lg border border-line-2 bg-surface px-3 text-[13px] text-ink transition-colors duration-150 hover:bg-raised">
                <Download size={16} strokeWidth={1.5} className="text-ink-3" />
                Tabla año por año (CSV)
              </button>
            </div>
          </div>
        </div>
      </Seccion>

      <Seccion id="comparar" titulo="Escenarios lado a lado" bajada="Guarda el escenario actual y compáralo con hasta tres más. El color sigue a cada escenario.">
        <Comparador s={s} onCargar={cargar} />
      </Seccion>

      <Seccion id="conviene" titulo="Qué decisión conviene" bajada="432 combinaciones de decisiones con los mismos supuestos de mercado, ordenadas según el criterio elegido.">
        <Optimizador
          s={s}
          onCargar={(n) => {
            cargar(n);
            document.getElementById("simulador")?.scrollIntoView();
          }}
        />
      </Seccion>

      <Seccion
        id="riesgo"
        titulo="Riesgo de mercado"
        bajada={
          <>
            1 500 simulaciones con una rentabilidad distinta cada año, según la volatilidad de cada fondo
            <Cita id="volatilidad" />
          </>
        }
      >
        {mc ? (
          <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
            <Tarjeta titulo="Pensión inicial">
              <div className="num font-serif text-[40px] leading-none text-ink">{soles(mc.pension.p50)}</div>
              <div className="mt-1 mb-4 text-[12px] text-ink-3">caso típico (mediana)</div>
              <Linea etiqueta="Mal escenario, percentil 10" valor={soles(mc.pension.p10)} />
              <Linea etiqueta="Buen escenario, percentil 90" valor={soles(mc.pension.p90)} />
              <Linea etiqueta={`Probabilidad de superar ${soles(s.pensionMinima)}`} valor={pct(mc.probSobreMinima, 0)} />
              <div className="mt-5">
                <Histograma mc={mc} minima={s.pensionMinima} />
                <div className="mt-1 text-[11px] text-ink-3">Simulaciones por rango de pensión; en verde, la mediana</div>
              </div>
            </Tarjeta>
            <Tarjeta titulo="Rango del fondo por edad">
              <div className="mb-4">
                <Leyenda items={[{ nombre: "Caso típico", color: "var(--accent)", linea: true }, { nombre: "5 de cada 10 casos", color: "rgba(31,92,69,0.28)" }, { nombre: "8 de cada 10 casos", color: "rgba(31,92,69,0.12)" }]} />
              </div>
              <GraficoAbanico mc={mc} anioNacimiento={s.anioNacimiento} />
            </Tarjeta>
          </div>
        ) : (
          <div className="font-mono text-[12px] text-ink-3">Simulando</div>
        )}
      </Seccion>

      <Seccion id="proyecto" titulo="La AFP como proyecto de inversión" bajada="Los aportes son la inversión y las pensiones el retorno. Se compara con invertir lo mismo por cuenta propia.">
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
            <Tarjeta titulo="Valor actual neto">
              <div className={`num font-serif text-[40px] leading-none ${r.evaluacion.van >= 0 ? "text-ink" : "text-negative"}`}>{miles(r.evaluacion.van)}</div>
              <div className="mt-1 text-[12px] text-ink-3">
                descontado al {pct(s.tasaDescuento, 1)} real
                <Cita id="descuento" />
              </div>
            </Tarjeta>
            <Tarjeta>
              <div className="grid gap-x-8 md:grid-cols-2">
                <div>
                  <Linea etiqueta="TIR real" valor={r.evaluacion.tir === null ? "—" : pct(r.evaluacion.tir, 2)} />
                  <Linea etiqueta="Recupero lo aportado a los" valor={r.evaluacion.edadRecuperacion ? `${r.evaluacion.edadRecuperacion} años` : "nunca"} />
                </div>
                <div>
                  <Linea etiqueta="Pensión en la AFP" valor={soles(r.pensionMensual)} />
                  <Linea etiqueta="Invirtiendo por mi cuenta" valor={soles(r.evaluacion.benchmarkPension)} cita="benchmark" />
                </div>
              </div>
              <p className="mt-4 text-[12px] leading-[18px] text-ink-3">
                Invertir por cuenta propia no paga comisión, pero no incluye seguro de invalidez, pensión mínima ni aporte forzado.
              </p>
            </Tarjeta>
          </div>
          <Tarjeta titulo="Flujo de caja por edad" nota={r.herencia > 0 ? `herencia de ${miles(r.herencia)} en el último año` : undefined}>
            <GraficoFlujos r={r} anioNacimiento={s.anioNacimiento} />
          </Tarjeta>
        </div>
      </Seccion>

      <Seccion id="metodo" titulo="Método, supuestos y fuentes">
        <Metodologia />
      </Seccion>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1280px] flex-wrap justify-between gap-4 px-6 py-8 text-[12px] text-ink-3 md:px-8">
          <span>Trabajo académico del curso Formulación, Evaluación y Gestión de Proyectos, UNMSM</span>
          <span>No es asesoría financiera</span>
        </div>
      </footer>
    </>
  );
}
