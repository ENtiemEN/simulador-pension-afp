"use client";
import type { Resultado } from "@/modelo/motor";
import type { Supuestos } from "@/modelo/parametros";
import { Animado, Linea, miles, pct, soles } from "./ui";

const MODALIDAD = { "retiro-programado": "retiro programado", "renta-vitalicia": "renta vitalicia", "retiro-95": "retiro del 95.5 %" };

/** El estado de cuenta proyectado: un documento de papel con el resultado de la simulación. */
export function EstadoCuenta({ s, r }: { s: Supuestos; r: Resultado }) {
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
          <div className="text-[13px] text-ink-2">{es95 ? "Pago único al jubilarme" : "Pensión mensual"}</div>
          <div className="num mt-1 font-serif text-[56px] leading-none tracking-[-0.02em] text-accent">
            <Animado valor={es95 ? r.pagoUnico : r.pensionMensual} formato={soles} />
          </div>
          <div className="mt-2 text-[12px] text-ink-3">
            {es95 ? `≈ ${soles(r.pensionMensual)} al mes hasta los ${s.edadMuerte}` : `${pct(r.tasaReemplazo, 0)} de mi último ingreso`}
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
