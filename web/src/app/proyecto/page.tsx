"use client";
import { GraficoFlujos } from "@/components/Graficos";
import { useSim } from "@/components/SimProvider";
import { VistaJuego } from "@/components/VistaJuego";
import { Animado, Cita, Linea, Tarjeta, miles, pct, soles } from "@/components/ui";

export default function Proyecto() {
  const { s, r } = useSim();
  const e = r.evaluacion;
  return (
    <VistaJuego>
      <div className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <Tarjeta>
            <div className="text-[13px] text-ink-2">VAN al {pct(s.tasaDescuento, 1)}</div>
            <div className={`num font-serif text-[40px] leading-none ${e.van >= 0 ? "text-accent" : "text-negative"}`}>
              <Animado valor={e.van} formato={miles} />
            </div>
            <div className="mt-2 text-[12px] text-ink-3">
              {e.van >= 0 ? "Conviene frente a la tasa" : "No alcanza la tasa"}
              <Cita id="descuento" />
            </div>
          </Tarjeta>
          <Tarjeta>
            <div className="grid gap-x-8 md:grid-cols-2">
              <div>
                <Linea etiqueta="TIR real" valor={e.tir === null ? "—" : pct(e.tir, 2)} />
                <Linea etiqueta="Recupero lo aportado" valor={e.edadRecuperacion ? `a los ${e.edadRecuperacion}` : "nunca"} />
              </div>
              <div>
                <Linea etiqueta="Pensión AFP" valor={soles(r.pensionMensual)} />
                <Linea etiqueta="Por mi cuenta" valor={soles(e.benchmarkPension)} cita="benchmark" />
              </div>
            </div>
          </Tarjeta>
        </div>
        <Tarjeta titulo="Flujo de caja" nota={r.herencia > 0 ? `incluye herencia de ${miles(r.herencia)}` : "S/ de 2027"}>
          <GraficoFlujos r={r} anioNacimiento={s.anioNacimiento} />
        </Tarjeta>
      </div>
    </VistaJuego>
  );
}
