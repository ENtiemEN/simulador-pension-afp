"use client";
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { normalizar, Supuestos } from "@/modelo/parametros";
import { Resultado, simular } from "@/modelo/motor";
import { Escenario, PRESET_INICIAL, PRESETS } from "./presets";

const CLAVE = "afp-simulador-v2";

interface Estado {
  s: Supuestos;
  base: string; // id del escenario de referencia del que se partió
  modificado: boolean;
  guardados: Escenario[];
}

interface Sim extends Estado {
  r: Resultado;
  nombre: string;
  set: (p: Partial<Supuestos>) => void;
  cargar: (s: Supuestos) => void;
  cargarPreset: (id: string) => void;
  guardar: (nombre: string) => Escenario;
  borrar: (id: string) => void;
  enlace: () => string;
}

const INICIAL: Estado = { s: PRESET_INICIAL.s, base: PRESET_INICIAL.id, modificado: false, guardados: [] };
const Ctx = createContext<Sim | null>(null);
export const useSim = () => useContext(Ctx)!;

const preset = (id: unknown) => PRESETS.find((p) => p.id === id);

/** Estado inicial: ?p=basico, ?v=2&s=… (enlace compartido) o lo último que se usó en este navegador. */
function leer(): Estado {
  let e = INICIAL;
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    if (g) {
      e = {
        s: normalizar(g.s ?? {}),
        base: preset(g.base)?.id ?? INICIAL.base,
        modificado: !!g.modificado,
        guardados: (Array.isArray(g.guardados) ? g.guardados : []).map((x: Escenario) => ({ id: String(x.id), nombre: String(x.nombre), desc: "Guardado", s: normalizar(x.s ?? {}) })),
      };
    }
  } catch {}
  try {
    const q = new URLSearchParams(location.search);
    const p = preset(q.get("p"));
    const s = q.get("s");
    if (p) e = { ...e, s: p.s, base: p.id, modificado: false };
    else if (s && q.get("v") === "2") e = { ...e, s: normalizar(JSON.parse(decodeURIComponent(atob(s)))), modificado: true };
    if (location.search) history.replaceState(null, "", location.pathname);
  } catch {}
  return e;
}

export function SimProvider({ children }: { children: ReactNode }) {
  const [e, setE] = useState<Estado>(INICIAL);
  const [listo, setListo] = useState(false);

  // El HTML se genera sin acceso al navegador: lo guardado se lee después de montar.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setE(leer());
    setListo(true);
  }, []);

  useEffect(() => {
    if (!listo) return;
    try {
      localStorage.setItem(CLAVE, JSON.stringify(e));
    } catch {}
  }, [e, listo]);

  const r = useMemo(() => simular(e.s), [e.s]);

  const valor: Sim = {
    ...e,
    r,
    nombre: e.modificado ? "Personalizado" : preset(e.base)!.nombre,
    set: (p) => setE((v) => ({ ...v, s: normalizar({ ...v.s, ...p }), modificado: true })),
    cargar: (s) => setE((v) => ({ ...v, s: normalizar(s), modificado: true })),
    cargarPreset: (id) => setE((v) => ({ ...v, s: preset(id)!.s, base: id, modificado: false })),
    guardar: (nombre) => {
      const nuevo = { id: `g${Date.now()}`, nombre, desc: "Guardado", s: e.s };
      setE((v) => ({ ...v, guardados: [...v.guardados, nuevo] }));
      return nuevo;
    },
    borrar: (id) => setE((v) => ({ ...v, guardados: v.guardados.filter((g) => g.id !== id) })),
    enlace: () => `${location.origin}/?v=2&s=${encodeURIComponent(btoa(encodeURIComponent(JSON.stringify(e.s))))}`,
  };

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
