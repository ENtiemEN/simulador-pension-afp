"use client";
import { ReactNode, useState } from "react";
import { Plus, X } from "lucide-react";
import { tasaReal } from "@/modelo/finanzas";
import { maxAniosAporte, simular, tasasDe } from "@/modelo/motor";
import { EstrategiaFondo, Fondo, LIMITES, MetodoReal, Modalidad, TipoAfiliado, TipoTasa } from "@/modelo/parametros";
import { useSim } from "./SimProvider";
import { anios, boton, Campo, Info, Opciones, pct, Pestanas, soles } from "./ui";

type Grupo = "trabajo" | "aportes" | "tasas" | "jubilacion";

function Lista({ titulo, ayuda, agregar, onAgregar, vacio, children }: { titulo: string; ayuda: ReactNode; agregar: string; onAgregar: () => void; vacio: string; children: ReactNode[] }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="flex items-center text-[13px] text-ink-2">
          {titulo}
          <Info>{ayuda}</Info>
        </span>
        <button type="button" onClick={onAgregar} className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[13px] text-accent transition-colors duration-150 hover:bg-accent-soft">
          <Plus size={14} strokeWidth={1.5} />
          {agregar}
        </button>
      </div>
      {children.length ? <div className="space-y-2">{children}</div> : <div className="rounded-lg border border-dashed border-line-2 px-3 py-2 text-[12px] text-ink-3">{vacio}</div>}
    </div>
  );
}

function Fila({ a, b, quitar, onQuitar, aviso }: { a: ReactNode; b: ReactNode; quitar: string; onQuitar: () => void; aviso?: string | false }) {
  return (
    <div>
      <div className="grid grid-cols-[1fr_1fr_32px] items-end gap-1">
        {a}
        {b}
        <button type="button" aria-label={quitar} title={quitar} onClick={onQuitar} className={`${boton.icono} w-8!`}>
          <X size={16} strokeWidth={1.5} />
        </button>
      </div>
      {aviso && <div className="mt-1 text-[12px] leading-4 text-negative">{aviso}</div>}
    </div>
  );
}

function Trabajo() {
  const { s, set } = useSim();
  const indep = s.tipoAfiliado === "independiente";
  return (
    <>
      <Opciones<TipoAfiliado>
        etiqueta="Tipo de afiliado"
        valor={s.tipoAfiliado}
        onChange={(v) => set({ tipoAfiliado: v })}
        opciones={[
          { valor: "dependiente", texto: "Dependiente" },
          { valor: "independiente", texto: "Independiente" },
        ]}
        ayuda={indep ? "Por honorarios: su aporte sube por ley de 2 % (2028) a 5 % (2034)." : "En planilla: aporta 10 % de su remuneración."}
        fuente={indep ? "aporteIndependiente" : "planilla"}
      />
      <div className={indep ? "grid grid-cols-2 gap-3" : ""}>
        <Campo etiqueta="Edad de inicio" valor={s.edadInicio} limites={LIMITES.edadInicio} paso={1} unidad="años" onChange={(v) => set({ edadInicio: v })} ayuda="Edad desde la que empieza la proyección." />
        {indep && (
          <Campo etiqueta="Año de inicio" valor={s.anioInicio} limites={LIMITES.anioInicio} paso={1} onChange={(v) => set({ anioInicio: v })} ayuda="Define qué tasa legal corresponde a cada año." fuente="inicio2028" />
        )}
      </div>
      <Campo etiqueta="Ingreso mensual inicial" valor={s.ingresoInicial} limites={LIMITES.ingresoInicial} paso={100} unidad="S/" onChange={(v) => set({ ingresoInicial: v })} ayuda="Remuneración bruta al mes, en soles de hoy." />
      <div className="grid grid-cols-2 gap-3">
        <Campo
          etiqueta="Aumento"
          valor={s.aumento.pct}
          limites={LIMITES.aumentoPct}
          paso={0.01}
          unidad="%"
          onChange={(v) => set({ aumento: { ...s.aumento, pct: v } })}
          ayuda="Aumento periódico por encima de la inflación. Con 0 %, el sueldo solo mantiene su poder de compra."
        />
        <Campo etiqueta="Cada" valor={s.aumento.cadaAnios} limites={LIMITES.aumentoCada} paso={1} unidad="años" onChange={(v) => set({ aumento: { ...s.aumento, cadaAnios: v } })} />
      </div>
      <Lista
        titulo="Ascensos"
        ayuda="Desde esa edad, el sueldo pasa al monto indicado. Los aumentos periódicos siguen desde ahí."
        agregar="Ascenso"
        vacio="Sin ascensos"
        onAgregar={() => {
          const u = s.ascensos.at(-1);
          set({
            ascensos: [...s.ascensos, { edad: Math.min(s.edadJubilacion - 1, Math.max(s.edadInicio, u?.edad ?? 0) + 5), monto: Math.round(((u?.monto ?? s.ingresoInicial) * 1.3) / 100) * 100 }],
          });
        }}
      >
        {s.ascensos.map((a, i) => {
          const cambiar = (p: Partial<typeof a>) => set({ ascensos: s.ascensos.map((x, j) => (j === i ? { ...x, ...p } : x)) });
          return (
            <Fila
              key={i}
              a={<Campo etiqueta={i === 0 ? "Desde los" : undefined} aria={`Edad del ascenso ${i + 1}`} valor={a.edad} limites={[18, 75]} paso={1} unidad="años" onChange={(edad) => cambiar({ edad })} />}
              b={<Campo etiqueta={i === 0 ? "Nuevo sueldo" : undefined} aria={`Sueldo del ascenso ${i + 1}`} valor={a.monto} limites={LIMITES.ingresoInicial} paso={100} unidad="S/" onChange={(monto) => cambiar({ monto })} />}
              quitar="Quitar ascenso"
              onQuitar={() => set({ ascensos: s.ascensos.filter((_, j) => j !== i) })}
              aviso={(a.edad <= s.edadInicio || a.edad >= s.edadJubilacion) && `No se aplica: debe estar entre los ${s.edadInicio + 1} y ${s.edadJubilacion - 1} años`}
            />
          );
        })}
      </Lista>
    </>
  );
}

function Aportes() {
  const { s, set, r } = useSim();
  const max = maxAniosAporte(s);
  const { horizonte, aporta, laguna, sinAporte } = r.anios;
  const tramo = (n: number, clase: string) => n > 0 && <div className={clase} style={{ width: `${(n / horizonte) * 100}%` }} />;
  return (
    <>
      <Campo
        etiqueta="Años de aporte"
        valor={Math.min(s.aniosAporte ?? max, max)}
        limites={[0, max]}
        paso={1}
        unidad="años"
        onChange={(v) => set({ aniosAporte: v >= max ? null : v })}
        ayuda="Años en los que aporta, sin contar las lagunas. Al completarlos, el fondo sigue ganando interés sin nuevos aportes."
        nota={`Máximo ${max} con estas lagunas`}
      />
      <Lista
        titulo="Años sin aportar (lagunas)"
        ayuda="Periodos sin ingresos o sin aporte. El fondo sigue ganando interés."
        agregar="Laguna"
        vacio="Sin lagunas"
        onAgregar={() => {
          const u = s.lagunas.at(-1);
          set({ lagunas: [...s.lagunas, { edad: Math.min(s.edadJubilacion - 1, u ? u.edad + u.anios + 3 : s.edadInicio + 5), anios: 2 }] });
        }}
      >
        {s.lagunas.map((l, i) => {
          const cambiar = (p: Partial<typeof l>) => set({ lagunas: s.lagunas.map((x, j) => (j === i ? { ...x, ...p } : x)) });
          return (
            <Fila
              key={i}
              a={<Campo etiqueta={i === 0 ? "Desde los" : undefined} aria={`Edad de la laguna ${i + 1}`} valor={l.edad} limites={[18, 75]} paso={1} unidad="años" onChange={(edad) => cambiar({ edad })} />}
              b={<Campo etiqueta={i === 0 ? "Duración" : undefined} aria={`Duración de la laguna ${i + 1}`} valor={l.anios} limites={[1, 50]} paso={1} unidad="años" onChange={(n) => cambiar({ anios: n })} />}
              quitar="Quitar laguna"
              onQuitar={() => set({ lagunas: s.lagunas.filter((_, j) => j !== i) })}
              aviso={(l.edad + l.anios <= s.edadInicio || l.edad >= s.edadJubilacion) && `No se aplica: está fuera del periodo de ${s.edadInicio} a ${s.edadJubilacion} años`}
            />
          );
        })}
      </Lista>
      <div className="rounded-lg bg-raised p-3 text-[12px] leading-4 text-ink-2">
        <div className="mb-2 flex h-2 gap-0.5 overflow-hidden rounded-sm">
          {tramo(aporta, "bg-accent")}
          {tramo(laguna, "trama")}
          {tramo(sinAporte, "bg-[var(--neutral-1)]")}
        </div>
        {anios(horizonte)} hasta jubilarse: {aporta} con aporte, {laguna} de laguna
        {sinAporte > 0 && ` y ${sinAporte} sin aportar${s.tipoAfiliado === "independiente" && s.anioInicio < 2028 ? " (antes de 2028 no hay obligación)" : ""}`}
      </div>
      <Campo etiqueta="Aporte voluntario" valor={s.voluntario} limites={LIMITES.voluntario} paso={0.01} unidad="%" onChange={(v) => set({ voluntario: v })} ayuda="Porcentaje adicional del ingreso, además del aporte obligatorio." />
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Saldo actual" valor={s.saldoInicial} limites={LIMITES.saldoInicial} paso={1000} unidad="S/" onChange={(v) => set({ saldoInicial: v })} ayuda="Lo que ya tiene en su AFP." />
        <Campo
          etiqueta="Ya aportados"
          valor={s.aniosAportadosPrevios}
          limites={LIMITES.aniosAportadosPrevios}
          paso={1}
          unidad="años"
          onChange={(v) => set({ aniosAportadosPrevios: v })}
          ayuda="Años aportados antes de la edad de inicio. Cuentan para la pensión mínima."
          fuente="pensionMinima"
        />
      </div>
    </>
  );
}

const CICLO = { 3: "Interés hasta los 44 (Fondo 3)", 2: "Interés de 45 a 59 (Fondo 2)", 1: "Interés desde los 60 (Fondo 1)" };

function Tasas() {
  const { s, set, r } = useSim();
  const t = tasasDe(s);
  const otro: MetodoReal = s.metodoReal === "simple" ? "fisher" : "simple";
  const rOtro = simular({ ...s, metodoReal: otro });
  const fondos: Fondo[] = s.fondo === "ciclo" ? [3, 2, 1] : [s.fondo];
  return (
    <>
      <Opciones<EstrategiaFondo>
        etiqueta="Fondo"
        valor={s.fondo}
        onChange={(v) => set({ fondo: v })}
        opciones={[
          { valor: 1, texto: "1", titulo: "Conservador" },
          { valor: 2, texto: "2", titulo: "Mixto" },
          { valor: 3, texto: "3", titulo: "Crecimiento" },
          { valor: "ciclo", texto: "Por edad", titulo: "Fondo 3, luego 2 y luego 1" },
        ]}
        ayuda="Cada fondo propone una tasa de interés, que se puede cambiar abajo."
        fuente="rentabilidad"
      />
      {fondos.map((f) => (
        <Campo
          key={f}
          etiqueta={s.fondo === "ciclo" ? CICLO[f] : "Tasa de interés anual"}
          valor={s.rentNominal[f]}
          limites={LIMITES.tasa}
          paso={0.005}
          unidad="%"
          onChange={(v) => set({ rentNominal: { ...s.rentNominal, [f]: v } })}
          ayuda="Rentabilidad del fondo antes de descontar la inflación."
        />
      ))}
      <Opciones<TipoTasa>
        etiqueta="Tipo de tasa"
        valor={s.tipoTasa}
        onChange={(v) => set({ tipoTasa: v })}
        opciones={[
          { valor: "efectiva", texto: "Efectiva" },
          { valor: "nominal", texto: "Nominal" },
        ]}
        ayuda="Efectiva: lo que se gana en un año completo. Nominal: se capitaliza cada mes, así que su efectiva es (1 + j/12)¹² − 1."
      />
      <Campo etiqueta="Inflación anual" valor={s.inflacion} limites={LIMITES.inflacion} paso={0.005} unidad="%" onChange={(v) => set({ inflacion: v })} fuente="inflacion" />
      <Opciones<MetodoReal>
        etiqueta="Cálculo de la tasa real"
        valor={s.metodoReal}
        onChange={(v) => set({ metodoReal: v })}
        opciones={[
          { valor: "simple", texto: "Interés − inflación" },
          { valor: "fisher", texto: "Fisher" },
        ]}
        ayuda="La resta es la aproximación usual. Fisher es la exacta: (1 + i) / (1 + π) − 1."
      />
      <div className="num rounded-lg bg-raised p-3 text-[12px] leading-[18px] text-ink-2">
        {s.fondo === "ciclo" && <div>Al inicio (Fondo {r.filas[0].fondo})</div>}
        {s.tipoTasa === "nominal" && (
          <div>
            {pct(t.ingresada, 2)} nominal = {pct(t.efectiva, 2)} efectiva
          </div>
        )}
        <div className="text-[13px] text-ink">
          {s.metodoReal === "simple" ? `${pct(t.efectiva, 2)} − ${pct(s.inflacion, 2)}` : `(1 + ${pct(t.efectiva, 2)}) / (1 + ${pct(s.inflacion, 2)}) − 1`} ={" "}
          <strong className="font-medium text-accent">{pct(t.real, 2)} real</strong>
        </div>
        <div>{pct(t.neta, 2)} después de la comisión</div>
        <div className="mt-2 border-t border-line-2 pt-2">
          Con {otro === "simple" ? "la resta simple" : "Fisher"}: {pct(tasaReal(t.efectiva, s.inflacion, otro), 2)} real y {soles(rOtro.pensionMensual)} al mes
        </div>
      </div>
      <Campo etiqueta="Comisión anual sobre el saldo" valor={s.comision} limites={LIMITES.comision} paso={0.0005} unidad="%" onChange={(v) => set({ comision: v })} fuente="comision" />
    </>
  );
}

const MODALIDAD: Record<Modalidad, string> = {
  "retiro-programado": "La AFP recalcula la pensión cada año según el saldo. Lo que queda al fallecer es herencia.",
  "renta-vitalicia": "Una aseguradora paga una pensión fija de por vida. No deja herencia.",
  "retiro-95": "Se retira el 95.5 % del fondo en un solo pago y se pierde la pensión mínima. Se muestra su equivalente mensual.",
};

function Jubilacion() {
  const { s, set } = useSim();
  return (
    <>
      <Campo
        etiqueta="Edad de jubilación"
        valor={s.edadJubilacion}
        limites={[Math.max(LIMITES.edadJubilacion[0], s.edadInicio + 1), LIMITES.edadJubilacion[1]]}
        paso={1}
        unidad="años"
        onChange={(v) => set({ edadJubilacion: v })}
        ayuda="La edad legal es 65 años."
      />
      <div>
        <Opciones<Modalidad>
          etiqueta="Forma de cobro"
          vertical
          valor={s.modalidad}
          onChange={(v) => set({ modalidad: v })}
          opciones={[
            { valor: "retiro-programado", texto: "Retiro programado" },
            { valor: "renta-vitalicia", texto: "Renta vitalicia" },
            { valor: "retiro-95", texto: "Retirar el 95.5 %" },
          ]}
          fuente={s.modalidad === "retiro-95" ? "retiro95" : s.modalidad === "renta-vitalicia" ? "rentaVitalicia" : undefined}
        />
        <p className="mt-2 text-[12px] leading-4 text-ink-3">{MODALIDAD[s.modalidad]}</p>
      </div>
      {s.modalidad === "renta-vitalicia" ? (
        <Campo etiqueta="Tasa real de la renta vitalicia" valor={s.tasaRentaVitalicia} limites={LIMITES.tasaJubilacion} paso={0.0025} unidad="%" onChange={(v) => set({ tasaRentaVitalicia: v })} fuente="rentaVitalicia" />
      ) : (
        <Campo
          etiqueta="Interés real en la jubilación"
          valor={s.rentRetiroProgramado}
          limites={LIMITES.tasaJubilacion}
          paso={0.0025}
          unidad="%"
          onChange={(v) => set({ rentRetiroProgramado: v })}
          ayuda="Lo que sigue ganando el saldo después de jubilarse, ya descontada la inflación."
        />
      )}
      <Campo etiqueta="Edad de fallecimiento" valor={s.edadMuerte} limites={[s.edadJubilacion + 1, LIMITES.edadMuerte[1]]} paso={1} unidad="años" onChange={(v) => set({ edadMuerte: v })} ayuda="Hasta qué edad se cuentan los pagos." fuente="mortalidad" />
      <Campo etiqueta="Pensión mínima" valor={s.pensionMinima} limites={[0, 10000]} paso={50} unidad="S/" onChange={(v) => set({ pensionMinima: v })} fuente="pensionMinima" />
    </>
  );
}

const VISTA = { trabajo: Trabajo, aportes: Aportes, tasas: Tasas, jubilacion: Jubilacion };

/** Todos los datos que se pueden modificar, en cuatro pestañas. */
export function Controles() {
  const [g, setG] = useState<Grupo>("trabajo");
  const Vista = VISTA[g];
  return (
    <div className="flex h-full min-h-0 flex-col">
      <Pestanas<Grupo>
        aria="Datos de la simulación"
        valor={g}
        onChange={setG}
        opciones={[
          { valor: "trabajo", texto: "Trabajo" },
          { valor: "aportes", texto: "Aportes" },
          { valor: "tasas", texto: "Tasas" },
          { valor: "jubilacion", texto: "Jubilación" },
        ]}
      />
      <div role="tabpanel" className="scroll-fino min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <Vista key={g} />
      </div>
    </div>
  );
}
