"use client";
import { ReactNode, useId, useState } from "react";
import { FUENTES } from "@/modelo/parametros";

export const soles = (x: number, dec = 0) =>
  "S/ " + x.toLocaleString("es-PE", { minimumFractionDigits: dec, maximumFractionDigits: dec });
export const miles = (x: number) =>
  Math.abs(x) >= 1e6 ? `S/ ${(x / 1e6).toFixed(2)} M` : `S/ ${Math.round(x / 1000).toLocaleString("es-PE")} mil`;
export const pct = (x: number, dec = 1) => `${(x * 100).toFixed(dec)} %`;

/** Ícono ⓘ con la fuente del dato en texto pequeño. */
export function Fuente({ id }: { id: keyof typeof FUENTES | string }) {
  const f = FUENTES[id];
  const [abierto, setAbierto] = useState(false);
  const tid = useId();
  if (!f) return null;
  return (
    <span className="relative inline-flex align-middle" onMouseEnter={() => setAbierto(true)} onMouseLeave={() => setAbierto(false)}>
      <button
        type="button"
        aria-describedby={tid}
        aria-label="Ver fuente"
        onFocus={() => setAbierto(true)}
        onBlur={() => setAbierto(false)}
        onClick={() => setAbierto((v) => !v)}
        className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full border border-line text-[9px] font-semibold text-ink-3 hover:border-ink-3 hover:text-ink-2"
      >
        i
      </button>
      <span
        id={tid}
        role="tooltip"
        className={`absolute left-1/2 top-5 z-30 w-64 -translate-x-1/2 rounded-md border border-line bg-surface p-2.5 text-left text-[11px] font-normal leading-snug text-ink-2 shadow-sm transition-opacity ${abierto ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        <span className="mb-1 block text-[9px] font-semibold uppercase tracking-wide text-ink-3">
          {f.tipo === "norma" ? "Norma" : f.tipo === "dato" ? "Dato oficial" : "Supuesto"}
        </span>
        {f.texto}
        {f.url && (
          <a href={f.url} target="_blank" rel="noreferrer" className="mt-1 block text-s1 underline underline-offset-2">
            Ver fuente
          </a>
        )}
      </span>
    </span>
  );
}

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
    <div className="py-1.5">
      <div className="flex items-baseline justify-between text-[13px]">
        <label htmlFor={id} className="text-ink-2">
          {p.etiqueta}
          {p.fuente && <Fuente id={p.fuente} />}
        </label>
        <span className="num font-medium text-ink">{p.formato ? p.formato(p.valor) : p.valor}</span>
      </div>
      <input
        id={id}
        type="range"
        min={p.min}
        max={p.max}
        step={p.paso}
        value={p.valor}
        onChange={(e) => p.onChange(Number(e.target.value))}
        className="mt-1 w-full"
      />
    </div>
  );
}

export function Segmentado<T extends string | number>(p: {
  etiqueta?: string;
  opciones: { valor: T; texto: string }[];
  valor: T;
  onChange: (v: T) => void;
  fuente?: string;
}) {
  return (
    <div className="py-1.5">
      {p.etiqueta && (
        <div className="mb-1 text-[13px] text-ink-2">
          {p.etiqueta}
          {p.fuente && <Fuente id={p.fuente} />}
        </div>
      )}
      <div role="radiogroup" aria-label={p.etiqueta} className="flex flex-wrap gap-1 rounded-lg bg-paper p-1">
        {p.opciones.map((o) => (
          <button
            key={String(o.valor)}
            role="radio"
            aria-checked={p.valor === o.valor}
            onClick={() => p.onChange(o.valor)}
            className={`flex-1 whitespace-nowrap rounded-md px-2 py-1 text-[12px] transition-colors ${
              p.valor === o.valor ? "bg-surface font-medium text-ink shadow-sm" : "text-ink-2 hover:text-ink"
            }`}
          >
            {o.texto}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Tarjeta({ titulo, children, className = "" }: { titulo?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-line bg-surface p-5 ${className}`}>
      {titulo && <h3 className="mb-3 text-[13px] font-medium text-ink-2">{titulo}</h3>}
      {children}
    </div>
  );
}

export function Kpi(p: { etiqueta: string; valor: string; nota?: string; fuente?: string; grande?: boolean }) {
  return (
    <div>
      <div className="text-[12px] text-ink-2">
        {p.etiqueta}
        {p.fuente && <Fuente id={p.fuente} />}
      </div>
      <div className={`num font-serif ${p.grande ? "text-4xl" : "text-2xl"} leading-tight text-ink`}>{p.valor}</div>
      {p.nota && <div className="mt-0.5 text-[11px] text-ink-3">{p.nota}</div>}
    </div>
  );
}

export function Seccion(p: { id: string; numero: string; titulo: string; bajada?: ReactNode; children: ReactNode }) {
  return (
    <section id={p.id} className="mx-auto max-w-6xl px-5 py-14">
      <div className="mb-6 max-w-3xl">
        <div className="font-mono text-[11px] text-ink-3">{p.numero}</div>
        <h2 className="font-serif text-3xl text-ink">{p.titulo}</h2>
        {p.bajada && <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{p.bajada}</p>}
      </div>
      {p.children}
    </section>
  );
}
