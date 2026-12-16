"use client";
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULTS, etapa, normalizar, Supuestos } from "@/modelo/parametros";
import { Resultado, simular } from "@/modelo/motor";
import { Escenario, PRESETS } from "./presets";

const CLAVE = "afp-simulador-v3";
const CLAVE_ANTERIOR = "afp-simulador-v2";
export const NOMBRE_INICIAL = "Mi simulación";
export const ACTUAL = "actual";
export const MAX_COMPARAR = 4;

interface Estado {
  s: Supuestos;
  nombre: string;
  guardados: Escenario[];
  comparar: (string | null)[]; // cada posición conserva su color
}

interface Sim extends Estado {
  r: Resultado;
  anterior: { s: Supuestos; nombre: string } | null; // para deshacer una carga
  elegidos: (Escenario & { casilla: number })[];
  set: (p: Partial<Supuestos>) => void;
  setNombre: (n: string) => void;
  cargar: (s: Supuestos, nombre?: string) => void;
  deshacer: () => void;
  guardar: () => string;
  borrar: (id: string) => void;
  alternar: (id: string) => void;
  enlace: () => string;
}

/** Caso de partida: una sola etapa y sin lagunas, para que no haya datos que el usuario no puso. */
const PARTIDA: Supuestos = { ...DEFAULTS, etapas: [etapa({ edad: 25, ingreso: 2500, aumento: { pct: 0.05, cadaAnios: 4 } })], lagunas: [] };
const INICIAL: Estado = { s: PARTIDA, nombre: NOMBRE_INICIAL, guardados: [], comparar: [ACTUAL, null, null, null] };
const Ctx = createContext<Sim | null>(null);
export const useSim = () => useContext(Ctx)!;

/** Caso guardado idéntico al que está abierto, si lo hay: se muestra una sola vez. */
export const copiaGuardada = (e: Pick<Estado, "s" | "nombre" | "guardados">) => e.guardados.find((g) => g.nombre === e.nombre && JSON.stringify(g.s) === JSON.stringify(e.s));

const esPlantilla = (nombre: string) => PRESETS.some((p) => p.nombre === nombre);

const leerGuardados = (v: unknown): Escenario[] => (Array.isArray(v) ? v : []).map((x: Escenario) => ({ id: String(x.id), nombre: String(x.nombre), desc: "Guardado", s: normalizar(x.s ?? {}) }));

/** Estado inicial: ?p=basico, ?v=3&s=… (enlace compartido) o lo último que se usó en este navegador. */
function leer(): Estado {
  let e = INICIAL;
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    const v2 = g ? null : JSON.parse(localStorage.getItem(CLAVE_ANTERIOR) ?? "null");
    if (g) {
      const guardados = leerGuardados(g.guardados);
      const existe = (id: unknown) => id === ACTUAL || [...PRESETS, ...guardados].some((x) => x.id === id);
      e = {
        s: normalizar(g.s ?? {}),
        nombre: String(g.nombre || NOMBRE_INICIAL),
        guardados,
        comparar: INICIAL.comparar.map((_, k) => (existe(g.comparar?.[k]) ? g.comparar[k] : null)),
      };
    } else if (v2) e = { ...INICIAL, s: v2.modificado ? normalizar(v2.s ?? {}) : PARTIDA, guardados: leerGuardados(v2.guardados) };
  } catch {}
  try {
    const q = new URLSearchParams(location.search);
    const p = PRESETS.find((x) => x.id === q.get("p"));
    const s = q.get("s");
    if (p) e = { ...e, s: p.s, nombre: p.nombre };
    else if (s && ["2", "3"].includes(q.get("v") ?? "")) e = { ...e, s: normalizar(JSON.parse(decodeURIComponent(atob(s)))), nombre: q.get("n")?.slice(0, 30) || NOMBRE_INICIAL };
    if (location.search) history.replaceState(null, "", location.pathname);
  } catch {}
  return e;
}

const ocupar = (c: Estado["comparar"], id: string) => {
  const libre = c.indexOf(null);
  return c.includes(id) || libre < 0 ? c : c.map((x, k) => (k === libre ? id : x));
};

export function SimProvider({ children }: { children: ReactNode }) {
  const [e, setE] = useState<Estado>(INICIAL);
  const [anterior, setAnterior] = useState<Sim["anterior"]>(null);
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
  const elegidos = useMemo(() => {
    const copia = copiaGuardada(e);
    const editado = !copia && e.guardados.some((g) => g.nombre === e.nombre);
    const todos: Escenario[] = [{ id: ACTUAL, nombre: editado ? `${e.nombre}, editado` : e.nombre, desc: "", s: e.s }, ...e.guardados, ...PRESETS];
    return e.comparar.flatMap((id, casilla) => {
      if (copia && id === copia.id && e.comparar.includes(ACTUAL)) return [];
      const x = todos.find((t) => t.id === id);
      return x ? [{ ...x, casilla }] : [];
    });
  }, [e]);

  const valor: Sim = {
    ...e,
    r,
    anterior,
    elegidos,
    set: (p) => {
      setAnterior(null);
      setE((v) => {
        // Al editar un caso recién guardado, su versión guardada pasa a la comparación.
        const copia = copiaGuardada(v);
        return { ...v, s: normalizar({ ...v.s, ...p }), nombre: esPlantilla(v.nombre) ? NOMBRE_INICIAL : v.nombre, comparar: copia ? ocupar(v.comparar, copia.id) : v.comparar };
      });
    },
    setNombre: (n) => setE((v) => ({ ...v, nombre: n.trim().slice(0, 30) || v.nombre })),
    cargar: (s, nombre) => {
      setAnterior({ s: e.s, nombre: e.nombre });
      setE((v) => ({ ...v, s: normalizar(s), nombre: nombre ?? (esPlantilla(v.nombre) ? NOMBRE_INICIAL : v.nombre) }));
    },
    deshacer: () => {
      if (anterior) setE((v) => ({ ...v, ...anterior }));
      setAnterior(null);
    },
    // Con un nombre propio actualiza ese caso; con el nombre inicial o el de una plantilla crea uno nuevo.
    guardar: () => {
      const generico = e.nombre === NOMBRE_INICIAL || esPlantilla(e.nombre);
      let n = e.guardados.length + 1;
      while (e.guardados.some((g) => g.nombre === `Caso ${n}`)) n++;
      const nombre = generico ? `Caso ${n}` : e.nombre;
      const previo = e.guardados.find((g) => g.nombre === nombre);
      const nuevo: Escenario = { id: previo?.id ?? `g${Date.now()}`, nombre, desc: "Guardado", s: e.s };
      setE((v) => ({ ...v, nombre, guardados: previo ? v.guardados.map((g) => (g.id === previo.id ? nuevo : g)) : [...v.guardados, nuevo] }));
      return nombre;
    },
    borrar: (id) => setE((v) => ({ ...v, guardados: v.guardados.filter((g) => g.id !== id), comparar: v.comparar.map((x) => (x === id ? null : x)) })),
    alternar: (id) => setE((v) => ({ ...v, comparar: v.comparar.includes(id) ? v.comparar.map((x) => (x === id ? null : x)) : ocupar(v.comparar, id) })),
    enlace: () => `${location.origin}/?v=3&n=${encodeURIComponent(e.nombre)}&s=${encodeURIComponent(btoa(encodeURIComponent(JSON.stringify(e.s))))}`,
  };

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
