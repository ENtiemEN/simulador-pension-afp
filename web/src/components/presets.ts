import type { Supuestos } from "@/modelo/parametros";

export const PRESETS: { nombre: string; desc: string; s: Partial<Supuestos> }[] = [
  { nombre: "Siempre independiente", desc: "Aporte legal 2 % → 5 %", s: {} },
  { nombre: "Empresario con sueldo", desc: "Desde los 35, S/ 10 000 en planilla", s: { edadEmpresario: 35, modoEmpresario: "sueldo", sueldoEmpresario: 10000 } },
  { nombre: "Empresario con dividendos", desc: "Desde los 35, sin aporte", s: { edadEmpresario: 35, modoEmpresario: "dividendos" } },
  { nombre: "Años sin clientes", desc: "2040 a 2044 sin ingresos", s: { lagunas: [{ desde: 2040, hasta: 2044 }] } },
  { nombre: "Con aporte voluntario", desc: "+5 % y fondo por ciclo de vida", s: { voluntario: 0.05, fondo: "ciclo" } },
];
