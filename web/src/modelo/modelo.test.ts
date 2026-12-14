import { describe, expect, it } from "vitest";
import { cuotaAnualidad, tir, van } from "./finanzas";
import { anualidadVitalicia, esperanzaVida } from "./mortalidad";
import { DEFAULTS, tasaIndependiente } from "./parametros";
import { simular } from "./motor";
import { montecarlo } from "./montecarlo";
import { optimizar } from "./optimizador";

describe("finanzas", () => {
  it("anualidad conocida", () => {
    expect(cuotaAnualidad(1000, 0.1, 1)).toBeCloseTo(1100, 6);
    expect(cuotaAnualidad(1200, 0, 12)).toBe(100);
  });
  it("VAN y TIR de flujos simples", () => {
    expect(van([-100, 110], 0.1)).toBeCloseTo(0, 9);
    expect(tir([-100, 110])!).toBeCloseTo(0.1, 6);
    expect(tir([-100, 0, 121])!).toBeCloseTo(0.1, 6);
  });
});

describe("validación cruzada con el trabajo de Carla", () => {
  it("reproduce S/ 173,030 y S/ 969", () => {
    const rn = 1.07 * (1 - 0.0078) - 1;
    let S = 380;
    for (let t = 0; t < 41; t++) S = S * (1 + rn) + 12 * 0.1 * 1230 * Math.pow(1.03, t);
    const real = S / Math.pow(1.02, 41);
    expect(Math.round(S)).toBeCloseTo(389699, -1);
    expect(Math.round(real)).toBeCloseTo(173030, -1);
    expect(cuotaAnualidad(real, 0.03, 20) / 12).toBeCloseTo(969, 0);
  });
});

describe("mortalidad", () => {
  it("esperanza a los 65 ≈ 22.5 años", () => {
    expect(esperanzaVida(65)).toBeCloseTo(22.5, 1);
    expect(anualidadVitalicia(65, 0.03)).toBeGreaterThan(14);
  });
});

describe("motor", () => {
  const r = simular(DEFAULTS);
  it("calendario legal de independientes", () => {
    expect([2027, 2028, 2030, 2032, 2034, 2050].map(tasaIndependiente)).toEqual([0, 0.02, 0.03, 0.04, 0.05, 0.05]);
  });
  it("no aporta en 2027 y aporta desde 2028", () => {
    expect(r.filas[0].aporteObligatorio).toBe(0);
    expect(r.filas[1].aporteObligatorio).toBeCloseTo(12 * 0.02 * 6000, 6);
  });
  it("se jubila en 2068 con más de 240 aportes", () => {
    expect(r.anioJubilacion).toBe(2068);
    expect(r.mesesAporte).toBeGreaterThanOrEqual(240);
    expect(r.pensionMensual).toBeGreaterThan(0);
  });
  it("empresario con dividendos aporta menos que el independiente", () => {
    const d = simular({ ...DEFAULTS, edadEmpresario: 35, modoEmpresario: "dividendos" });
    expect(d.fondoJubilacion).toBeLessThan(r.fondoJubilacion);
  });
  it("sin rentabilidad ni comisión, el fondo = suma de aportes", () => {
    const s = { ...DEFAULTS, comision: 0, inflacion: 0, rentNominal: { 1: 0, 2: 0, 3: 0 } };
    const z = simular(s);
    expect(z.fondoJubilacion).toBeCloseTo(z.totalAportado, 4);
  });
  it("la renta vitalicia paga lo mismo cada año", () => {
    const v = simular({ ...DEFAULTS, modalidad: "renta-vitalicia" });
    expect(v.jubilacion[0].pensionMensual).toBeCloseTo(v.jubilacion.at(-1)!.pensionMensual, 6);
  });
});

describe("montecarlo y optimizador", () => {
  it("percentiles ordenados y reproducibles", () => {
    const a = montecarlo(DEFAULTS, 300);
    const b = montecarlo(DEFAULTS, 300);
    expect(a.pension.p10).toBeLessThan(a.pension.p90);
    expect(a.pension.p50).toBe(b.pension.p50);
  });
  it("ranking ordenado por el objetivo", () => {
    const c = optimizar(DEFAULTS, "pension");
    expect(c[0].pension).toBeGreaterThanOrEqual(c[c.length - 1].pension);
  });
});
