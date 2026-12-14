"use client";
import { ReactNode, useEffect, useId, useRef, useState } from "react";
import { FUENTES } from "@/modelo/parametros";

/* ---------- Formato: un solo formato de soles en todo el sitio ---------- */
export const soles = (x: number) => "S/ " + Math.round(x).toLocaleString("es-PE");
export const miles = (x: number) =>
  Math.abs(x) >= 1e6 ? `S/ ${(x / 1e6).toLocaleString("es-PE", { maximumFractionDigits: 2 })} M` : `S/ ${Math.round(x / 1000).toLocaleString("es-PE")} mil`;
export const pct = (x: number, dec = 1) => `${(x * 100).toLocaleString("es-PE", { minimumFractionDigits: dec, maximumFractionDigits: dec })} %`;

/* ---------- Firma: la fuente de cada dato como cita legal ---------- */
export const CITAS: Record<string, string> = {
  aporteIndependiente: "DS 189-2025-EF, art. 28",
  inicio2028: "DS 189-2025-EF, art. 20",
  planilla: "DS 054-97-EF, art. 30",
  dividendos: "DS 189-2025-EF",
  comision: "SBS, licitación 2024",
  prima: "SBS",
  rentabilidad: "SBS · supuesto",
  volatilidad: "supuesto",
  inflacion: "BCRP",
  pensionMinima: "DS 189-2025-EF, art. 57",
  retiro95: "Ley 32445",
  mortalidad: "SBS SPP-2017 · aprox.",
  rentaVitalicia: "supuesto",
  ingresos: "supuesto propio",
  benchmark: "supuesto",
  descuento: "supuesto",
};

export function Cita({ id }: { id: string }) {
  const f = FUENTES[id];
  const [abierto, setAbierto] = useState(false);
  const tid = useId();
  if (!f) return null;
  const supuesto = f.tipo === "supuesto";
  return (
    <span className="relative inline-flex align-baseline" onMouseEnter={() => setAbierto(true)} onMouseLeave={() => setAbierto(false)}>
      <button
        type="button"
        aria-describedby={tid}
        onFocus={() => setAbierto(true)}
        onBlur={() => setAbierto(false)}
        onClick={() => setAbierto((v) => !v)}
        className={`ml-1.5 whitespace-nowrap font-mono text-[11px] leading-none underline decoration-dotted underline-offset-[3px] transition-colors duration-150 ${
          supuesto ? "text-ink-3 decoration-line-2 hover:text-ink-2" : "text-accent decoration-accent/40 hover:decoration-accent"
        }`}
      >
        {CITAS[id] ?? "fuente"}
      </button>
      <span
        id={tid}
        role="tooltip"
        className={`absolute left-0 top-6 z-30 w-72 rounded-lg border border-line bg-surface p-3 text-left text-[12px] font-normal leading-[18px] text-ink-2 shadow-[0_8px_24px_rgba(31,27,22,0.08)] transition-opacity duration-150 ${
          abierto ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <span className="mb-1 block font-mono text-[11px] text-ink-3">{f.tipo === "norma" ? "Norma" : f.tipo === "dato" ? "Dato oficial" : "Supuesto"}</span>
        {f.texto}
        {f.url && (
          <a href={f.url} target="_blank" rel="noreferrer" className="mt-2 block text-accent underline underline-offset-2">
            Ver fuente
          </a>
        )}
      </span>
    </span>
  );
}

/* ---------- Cifra que hace tween al cambiar ---------- */
export function Animado({ valor, formato }: { valor: number; formato: (v: number) => string }) {
  const [mostrado, setMostrado] = useState(valor);
  const desde = useRef(valor);
  useEffect(() => {
    const inicio = performance.now();
    const a = desde.current;
    let raf = 0;
    const paso = (t: number) => {
      const k = Math.min(1, (t - inicio) / 320);
      const e = 1 - Math.pow(1 - k, 3);
      const v = a + (valor - a) * e;
      setMostrado(v);
      desde.current = v;
      if (k < 1) raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [valor]);
  return <>{formato(mostrado)}</>;
}

/* ---------- Controles ---------- */
export function Deslizador(p: {
  etiqueta: string;
  valor: number;
  min: number;
  max: number;
  paso: number;
  onChange: (v: number) => void;
  formato?: (v: number) => string;
  fuente?: string;
}) {
  const id = useId();
  return (
    <div className="py-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] text-ink-2">
          {p.etiqueta}
          {p.fuente && <Cita id={p.fuente} />}
        </label>
        <span className="num shrink-0 font-mono text-[12px] text-ink">{p.formato ? p.formato(p.valor) : p.valor}</span>
      </div>
      <input id={id} type="range" min={p.min} max={p.max} step={p.paso} value={p.valor} onChange={(e) => p.onChange(Number(e.target.value))} className="mt-1 w-full" />
    </div>
  );
}

export function Opciones<T extends string | number>(p: {
  etiqueta?: string;
  opciones: { valor: T; texto: string }[];
  valor: T;
  onChange: (v: T) => void;
  fuente?: string;
  columnas?: number;
}) {
  return (
    <div className="py-2">
      {p.etiqueta && (
        <div className="mb-2 text-[13px] text-ink-2">
          {p.etiqueta}
          {p.fuente && <Cita id={p.fuente} />}
        </div>
      )}
      <div
        role="radiogroup"
        aria-label={p.etiqueta}
        className="grid gap-1 rounded-lg bg-raised p-1"
        style={{ gridTemplateColumns: `repeat(${p.columnas ?? p.opciones.length}, minmax(0, 1fr))` }}
      >
        {p.opciones.map((o) => {
          const activo = p.valor === o.valor;
          return (
            <button
              key={String(o.valor)}
              role="radio"
              aria-checked={activo}
              onClick={() => p.onChange(o.valor)}
              className={`h-8 truncate rounded-md px-2 text-[12px] transition-colors duration-150 ${
                activo ? "bg-surface text-ink shadow-[0_1px_2px_rgba(31,27,22,0.08)]" : "text-ink-2 hover:text-ink"
              }`}
            >
              {o.texto}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Tarjeta({ titulo, nota, children, className = "" }: { titulo?: ReactNode; nota?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-line bg-surface p-6 ${className}`}>
      {(titulo || nota) && (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          {titulo && <h3 className="text-[14px] font-medium text-ink">{titulo}</h3>}
          {nota && <span className="font-mono text-[11px] text-ink-3">{nota}</span>}
        </div>
      )}
      {children}
    </div>
  );
}

/** Fila etiqueta–valor, como una línea de estado de cuenta. */
export function Linea({ etiqueta, valor, fuerte, cita }: { etiqueta: ReactNode; valor: ReactNode; fuerte?: boolean; cita?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 last:border-0">
      <span className="text-[13px] text-ink-2">
        {etiqueta}
        {cita && <Cita id={cita} />}
      </span>
      <span className={`num shrink-0 whitespace-nowrap text-right font-mono ${fuerte ? "text-[14px] text-ink" : "text-[13px] text-ink"}`}>{valor}</span>
    </div>
  );
}

export function Seccion(p: { id: string; titulo: string; bajada?: ReactNode; children: ReactNode }) {
  return (
    <section id={p.id} className="mx-auto max-w-[1280px] px-6 py-24 md:px-8">
      <div className="mb-8 max-w-2xl">
        <h2 className="font-serif text-[36px] leading-[1.1] tracking-[-0.01em] text-ink">{p.titulo}</h2>
        {p.bajada && <p className="mt-3 text-[15px] leading-[24px] text-ink-2">{p.bajada}</p>}
      </div>
      {p.children}
    </section>
  );
}
