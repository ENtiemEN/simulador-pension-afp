import { DEFAULTS, Supuestos } from "../modelo/parametros";

export interface Escenario {
  id: string;
  nombre: string;
  desc: string;
  s: Supuestos;
}

/** Los tres modelos de referencia. Valores ilustrativos: sirven de punto de partida, no son una predicción. */
export const PRESETS: Escenario[] = [
  {
    id: "basico",
    nombre: "Básico",
    desc: "Sueldo bajo, dos lagunas y Fondo 1",
    s: {
      ...DEFAULTS,
      ingresoInicial: 1500,
      aumento: { pct: 0.03, cadaAnios: 5 },
      ascensos: [],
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
      ingresoInicial: 4000,
      aumento: { pct: 0.06, cadaAnios: 3 },
      ascensos: [
        { edad: 32, monto: 7000 },
        { edad: 42, monto: 11000 },
      ],
      lagunas: [],
      fondo: 3,
    },
  },
];

export const PRESET_INICIAL = PRESETS[1];
