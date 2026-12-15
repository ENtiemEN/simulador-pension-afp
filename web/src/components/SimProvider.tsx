"use client";
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULTS, Supuestos } from "@/modelo/parametros";
import { Resultado, simular } from "@/modelo/motor";
import { montecarlo, ResultadoMC } from "@/modelo/montecarlo";
import { PRESETS } from "./presets";

interface Sim {
  s: Supuestos;
  r: Resultado;
  mc: ResultadoMC | null;
  preset: string | null;
  set: (p: Partial<Supuestos>) => void;
  setPreset: (n: string | null) => void;
  cargar: (s: Supuestos) => void;
  enlace: () => string;
  csv: () => void;
}

const Ctx = createContext<Sim | null>(null);
export const useSim = () => useContext(Ctx)!;

/** Estado de la simulación compartido por todas las rutas (se guarda en localStorage y en ?s=). */
export function SimProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Supuestos>(DEFAULTS);
  const [preset, setPreset] = useState<string | null>(PRESETS[0].nombre);
  const [listo, setListo] = useState(false);
  const [mc, setMc] = useState<ResultadoMC | null>(null);

  useEffect(() => {
    try {
      const params = new URLSearchParams(location.search);
      const q = params.get("s");
      const p = PRESETS[Number(params.get("p"))];
      if (params.has("p") && p) {
        setS({ ...DEFAULTS, ...p.s });
        setPreset(p.nombre);
        history.replaceState(null, "", location.pathname);
      } else if (q) {
        setS({ ...DEFAULTS, ...JSON.parse(decodeURIComponent(atob(q))) });
        setPreset(null);
        history.replaceState(null, "", location.pathname);
      } else {
        const g = localStorage.getItem("sim");
        if (g) {
          setS({ ...DEFAULTS, ...JSON.parse(g) });
          const p = localStorage.getItem("sim-preset");
          setPreset(p && p !== "null" ? p : null);
        }
      }
    } catch {}
    setListo(true);
  }, []);

  useEffect(() => {
    if (!listo) return;
    localStorage.setItem("sim", JSON.stringify(s));
    localStorage.setItem("sim-preset", String(preset));
  }, [s, preset, listo]);

  const r = useMemo(() => simular(s), [s]);

  useEffect(() => {
    const t = setTimeout(() => setMc(montecarlo(s, 1500)), 300);
    return () => clearTimeout(t);
  }, [s]);

  const valor: Sim = {
    s,
    r,
    mc,
    preset,
    setPreset,
    set: (p) => setS((v) => ({ ...v, ...p })),
    cargar: (n) => {
      setS(n);
      setPreset(null);
    },
    enlace: () => `${location.origin}/simulacion?s=${btoa(encodeURIComponent(JSON.stringify(s)))}`,
    csv: () => {
      const enc = "Año,Edad,Ingreso mensual,Régimen,Fondo,Aporte obligatorio,Aporte voluntario,Rentabilidad,Saldo (S/ 2027),Saldo nominal";
      const filas = r.filas.map((f) =>
        [f.anio, f.edad, f.ingreso.toFixed(0), f.regimen, f.fondo, f.aporteObligatorio.toFixed(0), f.aporteVoluntario.toFixed(0), f.rentabilidad.toFixed(0), f.saldo.toFixed(0), f.saldoNominal.toFixed(0)].join(","),
      );
      const jub = r.jubilacion.map((j) => `${j.anio},${j.edad},,jubilado,,,,,${j.saldo.toFixed(0)},pensión ${j.pensionMensual.toFixed(0)}`);
      const blob = new Blob(["﻿" + [enc, ...filas, ...jub].join("\n")], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "simulacion-afp.csv";
      a.click();
    },
  };

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
