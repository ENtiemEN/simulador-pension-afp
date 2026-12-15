"use client";
import { ReactNode } from "react";
import { Controles } from "./Controles";
import { useSim } from "./SimProvider";

/** Vista para probar parámetros: panel a la izquierda, resultados a la derecha, sin bajar la página. */
export function VistaJuego({ children }: { children: ReactNode }) {
  const { s, set, preset, setPreset } = useSim();
  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] md:grid-cols-[300px_minmax(0,1fr)] md:grid-rows-1">
      <aside className="scroll-fino max-h-[40vh] overflow-y-auto border-b border-line bg-surface px-4 pt-4 pb-3 md:max-h-none md:border-r md:border-b-0">
        <Controles s={s} set={set} preset={preset} setPreset={setPreset} />
      </aside>
      <section className="scroll-fino min-h-0 min-w-0 overflow-y-auto p-6">{children}</section>
    </div>
  );
}

/** Vista sin panel de parámetros, con scroll propio. */
export function VistaSimple({ children, ancho = "max-w-[1200px]" }: { children: ReactNode; ancho?: string }) {
  return (
    <div className="scroll-fino h-full overflow-y-auto">
      <div className={`mx-auto ${ancho} p-6`}>{children}</div>
    </div>
  );
}
