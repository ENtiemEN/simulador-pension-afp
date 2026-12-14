/**
 * "¿Cuál me conviene?": recorre combinaciones de decisiones y las ordena según un objetivo.
 * Los supuestos de mercado (rentabilidad, inflación, mortalidad) quedan fijos;
 * solo cambian las decisiones del afiliado.
 */
import { EstrategiaFondo, ModoEmpresario, Modalidad, Supuestos } from "./parametros";
import { simular } from "./motor";
import { montecarlo } from "./montecarlo";

export type Objetivo = "pension" | "pensionSegura" | "eficiencia" | "totalCobrado" | "van" | "tir";

export const NOMBRE_OBJETIVO: Record<Objetivo, string> = {
  pension: "Mayor pensión mensual",
  pensionSegura: "Mayor pensión en un mal escenario (P10)",
  eficiencia: "Más soles cobrados por sol aportado",
  totalCobrado: "Más dinero total hasta morir",
  van: "Mayor VAN (como proyecto)",
  tir: "Mayor TIR",
};

export interface Decision {
  modoEmpresario: ModoEmpresario | "nunca";
  voluntario: number;
  fondo: EstrategiaFondo;
  modalidad: Modalidad;
  edadJubilacion: number;
}

export interface Candidato extends Decision {
  pension: number;
  totalCobrado: number;
  van: number;
  tir: number | null;
  totalAportado: number;
  herencia: number;
  pensionP10?: number;
  eficiencia: number;
}

export const OPCIONES = {
  modoEmpresario: ["nunca", "sueldo", "dividendos"] as const,
  voluntario: [0, 0.02, 0.05, 0.1],
  fondo: [1, 2, 3, "ciclo"] as EstrategiaFondo[],
  modalidad: ["retiro-programado", "renta-vitalicia", "retiro-95"] as Modalidad[],
  edadJubilacion: [65, 67, 70],
};

export function aplicar(s: Supuestos, d: Decision): Supuestos {
  return {
    ...s,
    edadEmpresario: d.modoEmpresario === "nunca" ? null : (s.edadEmpresario ?? 35),
    modoEmpresario: d.modoEmpresario === "nunca" ? s.modoEmpresario : d.modoEmpresario,
    voluntario: d.voluntario,
    fondo: d.fondo,
    modalidad: d.modalidad,
    edadJubilacion: d.edadJubilacion,
  };
}

export function optimizar(s: Supuestos, objetivo: Objetivo): Candidato[] {
  const out: Candidato[] = [];
  for (const modoEmpresario of OPCIONES.modoEmpresario)
    for (const voluntario of OPCIONES.voluntario)
      for (const fondo of OPCIONES.fondo)
        for (const modalidad of OPCIONES.modalidad)
          for (const edadJubilacion of OPCIONES.edadJubilacion) {
            const d: Decision = { modoEmpresario, voluntario, fondo, modalidad, edadJubilacion };
            const r = simular(aplicar(s, d));
            out.push({
              ...d,
              pension: r.pensionMensual,
              totalCobrado: r.totalCobrado,
              van: r.evaluacion.van,
              tir: r.evaluacion.tir,
              totalAportado: r.totalAportado,
              herencia: r.herencia,
              eficiencia: r.totalAportado > 0 ? (r.totalCobrado + r.herencia) / r.totalAportado : 0,
            });
          }
  if (objetivo === "pensionSegura") {
    // El P10 se calcula solo para las 30 combinaciones con mayor pensión esperada (costo de cómputo).
    out.sort((a, b) => b.pension - a.pension);
    for (const c of out.slice(0, 30)) c.pensionP10 = montecarlo(aplicar(s, c), 150, 7).pension.p10;
    return out.slice(0, 30).sort((a, b) => b.pensionP10! - a.pensionP10!);
  }
  const clave = (c: Candidato) =>
    objetivo === "tir" ? (c.tir ?? -1) : c[objetivo as Exclude<Objetivo, "tir" | "pensionSegura">];
  return out.sort((a, b) => clave(b) - clave(a));
}
