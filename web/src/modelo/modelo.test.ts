import { describe, expect, it } from "vitest";
import { cuotaAnualidad, nominalAEfectiva, tasaReal, tir, van } from "./finanzas";
import { anualidadVitalicia, esperanzaVida } from "./mortalidad";
import { PRESETS } from "../components/presets";
import { DEFAULTS, etapa, Etapa, normalizar, Supuestos, tasaIndependiente } from "./parametros";
import { ingresoALaEdad, maxAniosAporte, simular } from "./motor";
import { montecarlo } from "./montecarlo";
import { optimizar } from "./optimizador";
import { acumular, ahorroIndexado, comparar, rangos, tasasIndexado } from "./inversion";
import { diagnosticar } from "./diagnostico";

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

describe("validación cruzada con un trabajo de referencia del curso", () => {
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

describe("tasas", () => {
  it("real simple = interés − inflación; Fisher es la exacta", () => {
    expect(tasaReal(0.07, 0.02, "simple")).toBeCloseTo(0.05, 12);
    expect(tasaReal(0.07, 0.02, "fisher")).toBeCloseTo(0.0490196, 6);
  });
  it("nominal capitalizable mensualmente a efectiva", () => {
    expect(nominalAEfectiva(0.12)).toBeCloseTo(0.126825, 6);
  });
  it("cadena completa hasta la neta de comisión", () => {
    const t = simular(DEFAULTS).tasas;
    expect(t.real).toBeCloseTo(0.05, 12);
    expect(t.neta).toBeCloseTo(1.05 * 0.9932 - 1, 12);
  });
  it("Fisher da menos fondo que la resta simple", () => {
    expect(simular({ ...DEFAULTS, metodoReal: "fisher" }).fondoJubilacion).toBeLessThan(simular(DEFAULTS).fondoJubilacion);
  });
});

describe("plan laboral", () => {
  const base: Supuestos = { ...DEFAULTS, etapas: [etapa({ ingreso: 1000, aumento: { pct: 0.1, cadaAnios: 2 } })], lagunas: [] };
  const estados = (s: Supuestos) => simular(s).anios;
  it("aumento cada N años y etapa nueva que reinicia la base", () => {
    expect([25, 26, 27, 29].map((e) => ingresoALaEdad(base, e))).toEqual([1000, 1000, 1100, 1100 * 1.1].map((x) => expect.closeTo(x, 6)));
    const s = { ...base, etapas: [...base.etapas, etapa({ edad: 30, ingreso: 5000, aumento: { pct: 0.1, cadaAnios: 2 } })] };
    expect([29, 30, 31, 32].map((e) => ingresoALaEdad(s, e))).toEqual([1210, 5000, 5000, 5500].map((x) => expect.closeTo(x, 6)));
  });
  it("lagunas al inicio, superpuestas y más allá de la jubilación", () => {
    expect(estados({ ...base, lagunas: [{ edad: 25, anios: 3 }] })).toEqual({ horizonte: 40, aporta: 37, laguna: 3, sinAporte: 0 });
    expect(estados({ ...base, lagunas: [{ edad: 30, anios: 4 }, { edad: 32, anios: 4 }] }).laguna).toBe(6);
    expect(estados({ ...base, lagunas: [{ edad: 63, anios: 10 }] }).laguna).toBe(2);
  });
  it("años de aporte: salta lagunas y luego deja de aportar", () => {
    const s = { ...base, aniosAporte: 10, lagunas: [{ edad: 30, anios: 2 }] };
    const r = simular(s);
    expect(r.anios).toEqual({ horizonte: 40, aporta: 10, laguna: 2, sinAporte: 28 });
    expect(r.filas.filter((f) => f.estado === "aporta").at(-1)!.edad).toBe(36);
    expect(maxAniosAporte(s)).toBe(38);
  });
  it("dependiente aporta 10 %; independiente sigue el calendario legal", () => {
    expect([2027, 2028, 2030, 2032, 2034, 2050].map(tasaIndependiente)).toEqual([0, 0.02, 0.03, 0.04, 0.05, 0.05]);
    expect(simular(base).filas[0].aporteObligatorio).toBeCloseTo(1200, 6);
    const i = simular({ ...base, etapas: [etapa({ tipo: "independiente", ingreso: 1000 })] });
    expect(i.filas[0].estado).toBe("sin-obligacion");
    expect(i.filas[1].aporteObligatorio).toBeCloseTo(12 * 0.02 * 1000, 6);
  });
});

describe("motor", () => {
  const r = simular(DEFAULTS);
  it("saldo inicial sin aportes = interés compuesto", () => {
    const z = simular({ ...DEFAULTS, aniosAporte: 0, saldoInicial: 10000 });
    expect(z.fondoJubilacion).toBeCloseTo(10000 * Math.pow(1.05 * 0.9932, 40), 4);
    expect(z.evaluacion.flujos[0].flujo).toBe(-10000);
  });
  it("sueldo constante = valor futuro de una anualidad mensual", () => {
    const z = simular({ ...DEFAULTS, etapas: [etapa({ ingreso: 1000 })], lagunas: [] });
    const i = Math.pow(1.05 * 0.9932, 1 / 12) - 1;
    expect(z.fondoJubilacion).toBeCloseTo((100 * (Math.pow(1 + i, 480) - 1)) / i, 4);
  });
  it("los años previos cuentan para la pensión mínima", () => {
    const s = { ...DEFAULTS, edadInicio: 50, lagunas: [] };
    expect(simular(s).accedePensionMinima).toBe(false);
    expect(simular({ ...s, aniosAportadosPrevios: 5 }).accedePensionMinima).toBe(true);
  });
  it("pensión anual = 12 mensuales, en todas las modalidades", () => {
    for (const modalidad of ["retiro-programado", "renta-vitalicia", "retiro-95"] as const) {
      const x = simular({ ...DEFAULTS, modalidad });
      expect(x.pensionAnual).toBeCloseTo(12 * x.pensionMensual, 6);
      expect(x.pensionMensual).toBeGreaterThan(0);
    }
  });
  it("saldo inicial + aportes + rentabilidad = fondo", () => {
    const z = simular({ ...DEFAULTS, saldoInicial: 5000 });
    expect(5000 + z.totalAportado + z.filas.reduce((a, f) => a + f.rentabilidad, 0)).toBeCloseTo(z.fondoJubilacion, 4);
  });
  it("la renta vitalicia paga lo mismo cada año", () => {
    const v = simular({ ...DEFAULTS, modalidad: "renta-vitalicia" });
    expect(v.jubilacion[0].pensionMensual).toBeCloseTo(v.jubilacion.at(-1)!.pensionMensual, 6);
  });
  it("más aporte, más edad o más tasa dan más pensión; más inflación, menos", () => {
    const p = (x: Partial<Supuestos>) => simular({ ...DEFAULTS, ...x }).pensionMensual;
    expect(p({ ahorroExtra: 0.05 })).toBeGreaterThan(r.pensionMensual);
    expect(p({ edadJubilacion: 67 })).toBeGreaterThan(r.pensionMensual);
    expect(p({ rentNominal: { 1: 0.05, 2: 0.08, 3: 0.09 } })).toBeGreaterThan(r.pensionMensual);
    expect(p({ inflacion: 0.03 })).toBeLessThan(r.pensionMensual);
  });
});

describe("escenarios y datos guardados", () => {
  it("básico < intermedio < optimista", () => {
    const [b, i, o] = PRESETS.map((p) => simular(p.s));
    expect(b.fondoJubilacion).toBeLessThan(i.fondoJubilacion);
    expect(i.fondoJubilacion).toBeLessThan(o.fondoJubilacion);
    expect(b.pensionMensual).toBeLessThan(i.pensionMensual);
    expect(i.pensionMensual).toBeLessThan(o.pensionMensual);
  });
  it("normalizar no altera un escenario válido y repara uno dañado", () => {
    for (const p of PRESETS) expect(normalizar(p.s)).toEqual(p.s);
    const x = normalizar({ edadInicio: 64, edadJubilacion: 50, edadMuerte: 10, inflacion: NaN, lagunas: [null] as never, fondo: 9 as never });
    expect(x.edadJubilacion).toBe(65);
    expect(x.edadMuerte).toBe(66);
    expect(x.inflacion).toBe(DEFAULTS.inflacion);
    expect(x.lagunas).toEqual([]);
    expect(x.fondo).toBe(2);
    expect(Number.isFinite(simular(x).pensionMensual)).toBe(true);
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

describe("carrera por etapas", () => {
  it("subir la edad de inicio sobre otras etapas no las reordena ni cambia sus datos", () => {
    const ver = (s: Supuestos) => s.etapas.map((e) => [e.edad, e.tipo]);
    const carrera = normalizar({ ...DEFAULTS, edadInicio: 25, etapas: [etapa({ edad: 25 }), etapa({ edad: 38, tipo: "empresario" }), etapa({ edad: 30, tipo: "independiente" })] });
    expect(ver(carrera)).toEqual([[25, "dependiente"], [30, "independiente"], [38, "empresario"]]);
    const cruzada = normalizar(normalizar({ ...carrera, edadInicio: 60 }));
    expect(ver(cruzada)).toEqual([[60, "dependiente"], [30, "independiente"], [38, "empresario"]]);
    expect(normalizar({ ...cruzada, edadInicio: 25 })).toEqual(carrera);
  });

  const una = (e: Partial<Etapa>): Supuestos => ({ ...DEFAULTS, anioInicio: 2034, lagunas: [], etapas: [etapa({ ingreso: 10000, ...e })] });
  const aporte = (e: Partial<Etapa>) => simular(una(e)).filas[0].aporteObligatorio / 12;
  it("cada forma de trabajo aporta lo suyo", () => {
    expect(aporte({ tipo: "dependiente" })).toBeCloseTo(1000, 8);
    expect(aporte({ tipo: "independiente" })).toBeCloseTo(500, 8);
    expect(aporte({ tipo: "empresario", pago: "honorarios" })).toBeCloseTo(500, 8);
    expect(aporte({ tipo: "empresario", pago: "sueldo", sueldoPlanilla: 3000 })).toBeCloseTo(300, 8);
    expect(aporte({ tipo: "empresario", pago: "sueldo", sueldoPlanilla: 50000 })).toBeCloseTo(1000, 8);
    expect(aporte({ tipo: "empresario", pago: "dividendos" })).toBe(0);
    expect(simular(una({ tipo: "empresario", pago: "dividendos" })).fondoJubilacion).toBe(0);
  });
  it("los meses sin ingreso no aportan ni cuentan para los 240", () => {
    const r = simular(una({ tipo: "empresario", mesesSinIngreso: 18 }));
    expect(r.filas.slice(0, 3).map((f) => [f.estado, f.meses])).toEqual([["sin-ingreso", 0], ["aporta", 6], ["aporta", 12]]);
    expect(r.mesesAporte).toBe(480 - 18);
    expect(Object.values(r.anios).slice(1).reduce((a, b) => a + b, 0)).toBe(r.anios.horizonte);
  });
  // Cifras calculadas aparte, en Python, sin usar este motor.
  const mixta: Supuestos = {
    ...DEFAULTS,
    edadInicio: 22,
    lagunas: [],
    etapas: [
      etapa({ edad: 22, ingreso: 2500, aumento: { pct: 0.05, cadaAnios: 4 } }),
      etapa({ edad: 30, tipo: "independiente", ingreso: 5000 }),
      etapa({ edad: 38, tipo: "empresario", ingreso: 9000, sueldoPlanilla: 4000, capital: 30000, mesesSinIngreso: 6 }),
    ],
  };
  it("dependiente, independiente y empresario: coincide con el cálculo en Python", () => {
    const r = simular(mixta);
    const c = comparar(mixta);
    expect(r.fondoJubilacion).toBeCloseTo(447934.4104, 3);
    expect(r.totalAportado).toBeCloseTo(175800.0000, 3);
    expect(r.mesesAporte).toBe(510);
    expect(c.mismoDinero.indexado.fondo).toBeCloseTo(506608.8673, 3);
    expect(c.mismoDinero.indexado.mensual).toBeCloseTo(2649.0322, 3);
    expect(c.mismoDinero.afp.mensual).toBeCloseTo(2342.2264, 3);
    expect(c.capital).toEqual([{ edad: 38, monto: 30000, valor: expect.closeTo(105587.8403, 3) }]);
  });
  it("el diagnóstico da frases con cifras finitas", () => {
    for (const s of [mixta, una({ tipo: "empresario", pago: "dividendos" }), ...PRESETS.map((p) => p.s)]) {
      const d = diagnosticar(s, simular(s));
      expect(d.length).toBeGreaterThan(0);
      for (const h of d) expect(h.texto).not.toMatch(/NaN|Infinity|undefined/);
    }
  });
});

describe("fondo indexado", () => {
  it("con la misma tasa neta y sin impuesto da el mismo fondo que la AFP", () => {
    const neta = simular(DEFAULTS).tasas.neta;
    const s: Supuestos = { ...DEFAULTS, indexado: { indice: "propio", rentUSD: neta + DEFAULTS.inflacion, depreciacion: 0, comision: 0, volatilidad: 0.15, impuesto: 0 } };
    const c = comparar(s);
    expect(c.mismoDinero.indexado.fondo).toBeCloseTo(c.mismoDinero.afp.fondo, 4);
    expect(c.ahorro.indexado.fondo).toBeCloseTo(c.ahorro.afp.fondo, 4);
  });
  it("el impuesto grava la ganancia en soles corrientes", () => {
    const s = { ...DEFAULTS, etapas: [etapa({ ingreso: 0 })], saldoInicial: 1000 };
    const a = acumular(s, simular(s).filas, 1000, () => 0);
    const real = 1000 * Math.pow(1 + tasasIndexado(s).real, 40);
    expect(a.saldos.at(-1)).toBeCloseTo(real, 4);
    expect(a.impuesto).toBeCloseTo(0.08 * (real - 1000 / Math.pow(1.02, 40)), 4);
  });
  it("el ahorro que va al indexado no entra a la AFP", () => {
    const s: Supuestos = { ...DEFAULTS, ahorroExtra: 0.05, destinoExtra: "indexado" };
    expect(simular(s).fondoJubilacion).toBeCloseTo(simular(DEFAULTS).fondoJubilacion, 6);
    expect(ahorroIndexado(s, simular(s))).toBeGreaterThan(0);
    expect(comparar(s).ahorro.indexado.fondo).toBeCloseTo(simular(s).fondoJubilacion + ahorroIndexado(s, simular(s)), 6);
  });
  it("rangos ordenados", () => {
    const r = rangos(DEFAULTS, 300);
    expect(r.indexado.p10).toBeLessThan(r.indexado.p50);
    expect(r.indexado.p50).toBeLessThan(r.indexado.p90);
  });
});

describe("datos guardados con la versión anterior", () => {
  it("el tipo de afiliado y los ascensos pasan a etapas con el mismo resultado", () => {
    const viejo = { edadInicio: 25, tipoAfiliado: "dependiente", ingresoInicial: 2500, aumento: { pct: 0.05, cadaAnios: 4 }, ascensos: [{ edad: 20, monto: 9 }, { edad: 35, monto: 4000 }], voluntario: 0.03, lagunas: [{ edad: 40, anios: 2 }] } as const;
    const s = normalizar(viejo as never);
    expect(s.etapas.map((e) => [e.edad, e.ingreso])).toEqual([[25, 2500], [35, 4000]]);
    expect(s.ahorroExtra).toBe(0.03);
    expect(simular({ ...s, ahorroExtra: 0 }).fondoJubilacion).toBeCloseTo(simular(DEFAULTS).fondoJubilacion, 6);
  });
});
