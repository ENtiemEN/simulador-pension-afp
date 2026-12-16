"use client";
import { ReactNode, useState } from "react";
import { ChevronDown, Plus, Trash2, X } from "lucide-react";
import { tasaReal } from "@/modelo/finanzas";
import { ingresoALaEdad, maxAniosAporte, simular, tasasDe } from "@/modelo/motor";
import { EstrategiaFondo, Etapa, etapa, Fondo, LIMITES, MetodoReal, Modalidad, PagoEmpresario, TipoTasa, TipoTrabajo } from "@/modelo/parametros";
import { COLOR_TIPO, NOMBRE_TIPO } from "./etapas";
import { useSim } from "./SimProvider";
import { anios, boton, Campo, Info, Opciones, pct, Pestanas, soles } from "./ui";

type Grupo = "carrera" | "aportes" | "tasas" | "jubilacion";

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

const AYUDA_TIPO: Record<TipoTrabajo, { texto: string; fuente: string }> = {
  dependiente: { texto: "En planilla: aporta 10 % de su remuneración.", fuente: "planilla" },
  independiente: { texto: "Por honorarios: el aporte sube por ley de 2 % (2028) a 5 % (2034).", fuente: "aporteIndependiente" },
  empresario: { texto: "Su aporte depende de cómo se paga a sí mismo.", fuente: "planilla" },
};
const AYUDA_PAGO: Record<PagoEmpresario, string> = {
  sueldo: "Aporta 10 % del sueldo que se asigna en planilla.",
  honorarios: "Aporta como independiente: de 2 % a 5 % según el año.",
  dividendos: "No aporta a la AFP, salvo que ahorre por su cuenta.",
};

function EditorEtapa({ e, i }: { e: Etapa; i: number }) {
  const { s, set } = useSim();
  const cambiar = (p: Partial<Etapa>) => set({ etapas: s.etapas.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const negocio = e.tipo === "empresario";
  const min = (i === 1 ? s.edadInicio : s.etapas[i - 1]?.edad) + 1;
  const max = (s.etapas[i + 1]?.edad ?? s.edadJubilacion) - 1;
  return (
    <div className="space-y-3 border-t border-line px-3 pt-3 pb-3">
      <Opciones<TipoTrabajo>
        compacto
        aria={`Tipo de trabajo de la etapa ${i + 1}`}
        valor={e.tipo}
        onChange={(tipo) => cambiar({ tipo })}
        opciones={(Object.keys(NOMBRE_TIPO) as TipoTrabajo[]).map((v) => ({ valor: v, texto: NOMBRE_TIPO[v] }))}
      />
      <p className="flex items-center text-[12px] leading-4 text-ink-3">
        {AYUDA_TIPO[e.tipo].texto}
        <Info id={AYUDA_TIPO[e.tipo].fuente} />
      </p>
      <div className="grid grid-cols-2 gap-3">
        {i === 0 ? (
          <Campo etiqueta="Empieza a los" valor={s.edadInicio} limites={LIMITES.edadInicio} paso={1} unidad="años" onChange={(v) => set({ edadInicio: v })} ayuda="Edad desde la que empieza la proyección." />
        ) : (
          <Campo etiqueta="Empieza a los" valor={e.edad} limites={[Math.min(min, max), Math.max(min, max)]} paso={1} unidad="años" onChange={(edad) => cambiar({ edad })} />
        )}
        <Campo
          etiqueta="Ingreso mensual"
          valor={e.ingreso}
          limites={LIMITES.ingreso}
          paso={100}
          unidad="S/"
          onChange={(ingreso) => cambiar({ ingreso })}
          ayuda={negocio ? "Lo que gana usted con el negocio cada mes, no las ventas. En soles de hoy." : "Ingreso bruto al mes, en soles de hoy."}
        />
        <Campo etiqueta="Aumento" valor={e.aumento.pct} limites={LIMITES.aumentoPct} paso={0.01} unidad="%" onChange={(pct) => cambiar({ aumento: { ...e.aumento, pct } })} ayuda="Por encima de la inflación. Con 0 %, el ingreso solo mantiene su poder de compra." />
        <Campo etiqueta="Cada" valor={e.aumento.cadaAnios} limites={LIMITES.aumentoCada} paso={1} unidad="años" onChange={(cadaAnios) => cambiar({ aumento: { ...e.aumento, cadaAnios } })} />
      </div>
      {negocio && (
        <>
          <Opciones<PagoEmpresario>
            etiqueta="Se paga con"
            valor={e.pago}
            onChange={(pago) => cambiar({ pago })}
            fuente={e.pago === "dividendos" ? "dividendos" : e.pago === "honorarios" ? "aporteIndependiente" : "planilla"}
            opciones={[
              { valor: "sueldo", texto: "Sueldo" },
              { valor: "honorarios", texto: "Honorarios" },
              { valor: "dividendos", texto: "Dividendos" },
            ]}
          />
          <p className="text-[12px] leading-4 text-ink-3">{AYUDA_PAGO[e.pago]}</p>
          {e.pago === "sueldo" && (
            <Campo
              etiqueta="Sueldo en planilla"
              valor={e.sueldoPlanilla}
              limites={LIMITES.ingreso}
              paso={100}
              unidad="S/"
              onChange={(sueldoPlanilla) => cambiar({ sueldoPlanilla })}
              nota={e.sueldoPlanilla > e.ingreso ? "Supera su ingreso: se usa el ingreso" : undefined}
            />
          )}
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Capital inicial" valor={e.capital} limites={LIMITES.capital} paso={1000} unidad="S/" onChange={(capital) => cambiar({ capital })} ayuda="Lo que pone para abrir el negocio. No cambia la pensión: se compara con invertirlo en un fondo indexado." />
            <Campo etiqueta="Sin ingreso" valor={e.mesesSinIngreso} limites={LIMITES.mesesSinIngreso} paso={1} unidad="meses" onChange={(mesesSinIngreso) => cambiar({ mesesSinIngreso })} ayuda="Meses sin ganar al abrir el negocio. En ese tiempo no aporta." />
          </div>
        </>
      )}
      {i > 0 && (
        <button type="button" onClick={() => set({ etapas: s.etapas.filter((_, j) => j !== i) })} className="inline-flex h-7 items-center gap-1.5 rounded-md text-[13px] text-negative hover:underline">
          <Trash2 size={14} strokeWidth={1.5} />
          Quitar etapa
        </button>
      )}
    </div>
  );
}

function Carrera() {
  const { s, set } = useSim();
  const [abierta, setAbierta] = useState<number | null>(0);
  const porHonorarios = s.etapas.some((e) => e.tipo === "independiente" || (e.tipo === "empresario" && e.pago === "honorarios"));
  const ultima = s.etapas.at(-1)!;
  const desde = s.etapas.length > 1 ? ultima.edad : s.edadInicio;
  const hueco = s.edadJubilacion - 1 - desde;
  return (
    <>
      <p className="text-[12px] leading-4 text-ink-3">Cada etapa dura hasta la siguiente. Agregue una cuando cambie de trabajo o de sueldo.</p>
      <div className="space-y-2">
        {s.etapas.map((e, i) => {
          const edad = i === 0 ? s.edadInicio : e.edad;
          const fuera = i > 0 && (edad <= s.edadInicio || edad >= s.edadJubilacion);
          const activa = abierta === i;
          return (
            <div key={i} className={`rounded-lg border ${activa ? "border-ink-3" : "border-line-2"}`}>
              <button type="button" aria-expanded={activa} aria-label={`Etapa ${i + 1}: ${NOMBRE_TIPO[e.tipo]} desde los ${edad}`} onClick={() => setAbierta(activa ? null : i)} className="flex h-11 w-full items-center gap-2 px-3 text-left text-[13px]">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLOR_TIPO[e.tipo] }} />
                <span className="num w-5 text-ink-2">{edad}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{NOMBRE_TIPO[e.tipo]}</span>
                <span className="num text-ink-2">{soles(e.ingreso)}</span>
                <ChevronDown size={14} strokeWidth={1.5} className={`shrink-0 text-ink-3 transition-transform duration-150 ${activa ? "rotate-180" : ""}`} />
              </button>
              {fuera && <p className="px-3 pb-2 text-[12px] leading-4 text-negative">{`No se aplica: debe empezar entre los ${s.edadInicio + 1} y ${s.edadJubilacion - 1} años`}</p>}
              {activa && <EditorEtapa e={e} i={i} />}
            </div>
          );
        })}
      </div>
      <button
        type="button"
        disabled={hueco < 1 || s.etapas.length >= 12}
        onClick={() => {
          const edad = desde + Math.min(5, Math.max(1, Math.ceil(hueco / 2)));
          const ingreso = Math.round((ingresoALaEdad(s, edad) * 1.2) / 100) * 100;
          set({ etapas: [...s.etapas, etapa({ ...ultima, edad, ingreso, capital: 0, mesesSinIngreso: 0 })] });
          setAbierta(s.etapas.length);
        }}
        className={`${boton.secundario} w-full`}
      >
        <Plus size={16} strokeWidth={1.5} />
        Agregar etapa
      </button>
      {porHonorarios && (
        <Campo etiqueta="Año en que empieza la proyección" valor={s.anioInicio} limites={LIMITES.anioInicio} paso={1} onChange={(v) => set({ anioInicio: v })} ayuda="Define qué porcentaje legal corresponde a los honorarios de cada año." fuente="inicio2028" />
      )}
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
{sinAporte > 0 && ` y ${sinAporte} sin aportar`}
      </div>
      <Campo
        etiqueta="Ahorro extra"
        valor={s.ahorroExtra}
        limites={LIMITES.ahorroExtra}
        paso={0.01}
        unidad="%"
        onChange={(v) => set({ ahorroExtra: v })}
        ayuda="Porcentaje del ingreso que ahorra además del aporte obligatorio."
        nota={s.ahorroExtra > 0 ? `${soles(s.ahorroExtra * ingresoALaEdad(s, s.edadInicio))} al mes al empezar` : undefined}
      />
      {s.ahorroExtra > 0 && (
        <Opciones<"afp" | "indexado">
          etiqueta="Ese ahorro va a"
          valor={s.destinoExtra}
          onChange={(v) => set({ destinoExtra: v })}
          opciones={[
            { valor: "afp", texto: "La AFP" },
            { valor: "indexado", texto: "Fondo indexado" },
          ]}
        />
      )}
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

const VISTA = { carrera: Carrera, aportes: Aportes, tasas: Tasas, jubilacion: Jubilacion };

/** Todos los datos que se pueden modificar, en cuatro pestañas. */
export function Controles() {
  const [g, setG] = useState<Grupo>("carrera");
  const Vista = VISTA[g];
  return (
    <div className="flex h-full min-h-0 flex-col">
      <Pestanas<Grupo>
        aria="Datos de la simulación"
        valor={g}
        onChange={setG}
        opciones={[
          { valor: "carrera", texto: "Carrera" },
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
