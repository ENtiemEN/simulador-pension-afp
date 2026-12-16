import { DEFAULTS, etapa, Supuestos } from "../modelo/parametros";

export interface Escenario {
  id: string;
  nombre: string;
  desc: string;
  s: Supuestos;
}

const lento = { pct: 0.03, cadaAnios: 5 };
const rapido = { pct: 0.06, cadaAnios: 3 };

/** Plantillas: puntos de partida con valores ilustrativos, no predicciones. */
export const PRESETS: Escenario[] = [
  {
    id: "basico",
    nombre: "Básico",
    desc: "Sueldo bajo, dos lagunas y Fondo 1",
    s: {
      ...DEFAULTS,
      etapas: [etapa({ edad: 25, ingreso: 1500, aumento: lento })],
      lagunas: [
        { edad: 30, anios: 2 },
        { edad: 45, anios: 3 },
      ],
      fondo: 1,
      inflacion: 0.03,
      rentRetiroProgramado: 0.02,
      tasaRentaVitalicia: 0.02,
    },
  },
  { id: "intermedio", nombre: "Intermedio", desc: "Un ascenso, una laguna y Fondo 2", s: DEFAULTS },
  {
    id: "optimista",
    nombre: "Optimista",
    desc: "Dos ascensos, sin lagunas y Fondo 3",
    s: {
      ...DEFAULTS,
      etapas: [etapa({ edad: 25, ingreso: 4000, aumento: rapido }), etapa({ edad: 32, ingreso: 7000, aumento: rapido }), etapa({ edad: 42, ingreso: 11000, aumento: rapido })],
      lagunas: [],
      fondo: 3,
    },
  },
];
