"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DEFAULTS } from "@/modelo/parametros";
import { EstadoCuenta } from "@/components/EstadoCuenta";
import { PRESETS } from "@/components/presets";
import { useSim } from "@/components/SimProvider";
import { VistaSimple } from "@/components/VistaJuego";
import { Linea, pct, soles } from "@/components/ui";

export default function Resumen() {
  const { s, r, set, preset, setPreset } = useSim();
  const ingresos = s.etapas.map((e) => e.monto);
  const fondo = s.fondo === "ciclo" ? "Ciclo de vida" : `Fondo ${s.fondo}`;

  return (
    <VistaSimple>
      <div className="grid items-start gap-10 py-4 lg:grid-cols-[1fr_520px]">
        <div className="space-y-8">
          <div>
            <h2 className="font-serif text-[40px] leading-[1.05] tracking-[-0.02em] text-ink">Lo que la AFP me pagará desde {r.anioJubilacion}</h2>
            <p className="mt-3 max-w-md text-[14px] leading-[22px] text-ink-2">Independiente, aportando lo que fija la Ley 32123 desde 2028</p>
          </div>

          <div>
            <div className="mb-2 text-[13px] font-medium text-ink">Escenario</div>
            <div className="grid gap-1 sm:grid-cols-2">
              {PRESETS.map((p) => {
                const activo = preset === p.nombre;
                return (
                  <button
                    key={p.nombre}
                    onClick={() => {
                      set({ ...DEFAULTS, ...p.s });
                      setPreset(p.nombre);
                    }}
                    className={`rounded-lg border px-3 py-2.5 text-left transition-colors duration-150 ${activo ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-line-2"}`}
                  >
                    <div className={`text-[13px] ${activo ? "text-accent" : "text-ink"}`}>{p.nombre}</div>
                    <div className="text-[12px] text-ink-3">{p.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="max-w-lg">
            <div className="mb-1 text-[13px] font-medium text-ink">Supuestos</div>
            <Linea etiqueta="Aporte obligatorio" valor="2 % → 5 % (2034)" cita="aporteIndependiente" />
            <Linea etiqueta="Ingreso mensual" valor={`${soles(ingresos[0] ?? 0)} → ${soles(Math.max(...ingresos))}`} cita="ingresos" />
            <Linea etiqueta="Fondo · comisión" valor={`${fondo} · ${pct(s.comision, 2)}`} cita="comision" />
            <Linea etiqueta="Jubilación · fallecimiento" valor={`${s.edadJubilacion} · ${s.edadMuerte} años`} cita="mortalidad" />
          </div>

          <Link href="/simulacion" className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-[14px] font-medium text-white transition-opacity duration-150 hover:opacity-90 active:scale-[0.98]">
            Ajustar parámetros
            <ArrowRight size={16} strokeWidth={1.5} />
          </Link>
        </div>

        <div className="entrar">
          <EstadoCuenta s={s} r={r} />
        </div>
      </div>
    </VistaSimple>
  );
}
