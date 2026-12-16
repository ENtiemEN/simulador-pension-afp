"use client";
import { ReactNode, useEffect, useId, useRef, useState } from "react";
import { Info as IconoInfo, Minus, Plus } from "lucide-react";
import { FUENTES } from "@/modelo/parametros";

export * from "./formato";

/* ---------- Fuente o explicación de un dato ---------- */
const TIPO = { norma: "Norma", dato: "Dato oficial", supuesto: "Supuesto" };

export function Info({ id, children }: { id?: string; children?: ReactNode }) {
  const f = id ? FUENTES[id] : undefined;
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number } | null>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const cierre = useRef<ReturnType<typeof setTimeout>>(undefined);
  const tid = useId();
  const abrir = () => {
    clearTimeout(cierre.current);
    const b = boton.current!.getBoundingClientRect();
    const left = Math.max(8, Math.min(b.left - 12, innerWidth - 296));
    setPos(b.bottom > innerHeight - 200 ? { left, bottom: innerHeight - b.top + 4 } : { left, top: b.bottom + 4 });
  };
  const cerrar = () => {
    cierre.current = setTimeout(() => setPos(null), 120);
  };
  return (
    <span className="inline-flex align-middle" onMouseEnter={abrir} onMouseLeave={cerrar}>
      <button
        ref={boton}
        type="button"
        aria-label="Ver explicación o fuente"
        aria-describedby={pos ? tid : undefined}
        onFocus={abrir}
        onBlur={cerrar}
        onClick={abrir}
        onKeyDown={(e) => e.key === "Escape" && setPos(null)}
        className="ml-1 flex h-5 w-5 items-center justify-center rounded text-ink-3 transition-colors duration-150 hover:text-accent"
      >
        <IconoInfo size={14} strokeWidth={1.5} />
      </button>
      {pos && (
        <span
          id={tid}
          role="tooltip"
          style={pos}
          className="fixed z-50 w-72 rounded-lg border border-line-2 bg-surface p-3 text-left text-[12px] font-normal leading-[18px] text-ink-2 shadow-[0_8px_24px_rgba(31,27,22,0.1)]"
        >
          {children}
          {f && (
            <>
              <span className={`block font-medium text-ink ${children ? "mt-2" : ""}`}>{TIPO[f.tipo]}</span>
              {f.texto}
              {f.url && (
                <a href={f.url} target="_blank" rel="noreferrer" className="mt-1 block text-accent underline underline-offset-2">
                  Ver fuente
                </a>
              )}
            </>
          )}
        </span>
      )}
    </span>
  );
}

/* ---------- Cifra que hace tween al cambiar ---------- */
export function Animado({ valor, formato }: { valor: number; formato: (v: number) => string }) {
  const [mostrado, setMostrado] = useState(valor);
  const desde = useRef(valor);
  useEffect(() => {
    if (desde.current === valor) return;
    const inicio = performance.now();
    const a = desde.current;
    const dur = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 240;
    let raf = 0;
    const paso = (t: number) => {
      const k = dur ? Math.min(1, Math.max(0, (t - inicio) / dur)) : 1;
      const v = k === 1 ? valor : a + (valor - a) * (1 - Math.pow(1 - k, 3));
      setMostrado(v);
      desde.current = v;
      if (k < 1) raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [valor]);
  return <>{formato(mostrado)}</>;
}

/* ---------- Campo numérico con unidad, botones y límites ---------- */
type Unidad = "S/" | "%" | "años" | "meses" | "";

export function Campo(p: {
  etiqueta?: string;
  aria?: string;
  valor: number;
  limites: readonly [number, number];
  paso: number;
  unidad?: Unidad;
  onChange: (v: number) => void;
  ayuda?: ReactNode;
  fuente?: string;
  nota?: ReactNode;
}) {
  const id = useId();
  const esPct = p.unidad === "%";
  const k = esPct ? 100 : 1;
  const [min, max] = p.limites;
  const nombre = p.etiqueta ?? p.aria;
  const redondear = (v: number) => Number(v.toFixed(esPct ? 6 : 2));
  const mostrar = (v: number) => (esPct ? (v * k).toFixed(2) : v.toLocaleString("es-PE", { maximumFractionDigits: 2, useGrouping: p.unidad === "S/" }));
  const [borrador, setBorrador] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const rango = `Entre ${mostrar(min)} y ${mostrar(max)}${p.unidad && p.unidad !== "S/" ? ` ${p.unidad}` : ""}`;

  // En soles la coma separa miles; en porcentajes se acepta como decimal.
  const leer = (t: string) => {
    const limpio = esPct ? t.replace(",", ".").trim() : t.replace(/[,\s]/g, "");
    return limpio === "" ? NaN : redondear(Number(limpio) / k);
  };
  const admiteDecimal = p.unidad === "S/" || esPct;
  const valido = (v: number) => Number.isFinite(v) && v >= min && v <= max && (admiteDecimal || Number.isInteger(v));

  const escribir = (t: string) => {
    setBorrador(t);
    const v = leer(t);
    if (valido(v)) {
      setAviso(null);
      p.onChange(v);
    } else setAviso(rango);
  };
  const salir = () => {
    if (borrador !== null) {
      const v = leer(borrador);
      if (!valido(v)) {
        const numero = Number.isFinite(v);
        if (numero) p.onChange(Math.min(max, Math.max(min, admiteDecimal ? v : Math.round(v))));
        setAviso(`${rango}. ${numero ? "Se ajustó el valor" : "Se mantuvo el valor anterior"}`);
      }
    }
    setBorrador(null);
  };
  const mover = (d: number) => {
    setAviso(null);
    setBorrador(null);
    p.onChange(redondear(Math.min(max, Math.max(min, p.valor + d * p.paso))));
  };
  const texto = borrador ?? mostrar(p.valor);
  const lado = `flex h-full ${p.unidad === "S/" ? "w-6" : "w-8"} shrink-0 items-center justify-center text-ink-3 transition-colors duration-150 hover:bg-raised hover:text-ink disabled:opacity-30`;

  return (
    <div className="min-w-0">
      {p.etiqueta && (
        <div className="mb-1 flex min-h-5 items-center text-[13px] leading-5 text-ink-2">
          <label htmlFor={id}>{p.etiqueta}</label>
          {(p.ayuda || p.fuente) && <Info id={p.fuente}>{p.ayuda}</Info>}
        </div>
      )}
      <div
        className={`flex h-9 items-center overflow-hidden rounded-lg border bg-surface transition-colors duration-150 focus-within:border-accent ${aviso ? "border-negative" : "border-line-2 hover:border-ink-3"}`}
      >
        <button type="button" tabIndex={-1} aria-label={`Bajar ${nombre}`} disabled={p.valor <= min} onClick={() => mover(-1)} className={lado}>
          <Minus size={14} strokeWidth={1.5} />
        </button>
        <div className="flex min-w-0 flex-1 items-baseline justify-center gap-1">
          {p.unidad === "S/" && <span className="text-[12px] text-ink-3">S/</span>}
          <input
            id={id}
            aria-label={p.etiqueta ? undefined : p.aria}
            aria-invalid={!!aviso}
            inputMode="decimal"
            autoComplete="off"
            value={texto}
            onFocus={(e) => e.target.select()}
            onChange={(e) => escribir(e.target.value)}
            onBlur={salir}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                e.preventDefault();
                mover(e.key === "ArrowUp" ? 1 : -1);
              } else if (e.key === "Enter") e.currentTarget.blur();
            }}
            style={{ width: `${Math.max(2, texto.length) + 0.5}ch` }}
            className="num min-w-0 bg-transparent text-center text-[14px] text-ink focus-visible:outline-none"
          />
          {p.unidad && p.unidad !== "S/" && <span className="text-[12px] text-ink-3">{p.unidad}</span>}
        </div>
        <button type="button" tabIndex={-1} aria-label={`Subir ${nombre}`} disabled={p.valor >= max} onClick={() => mover(1)} className={lado}>
          <Plus size={14} strokeWidth={1.5} />
        </button>
      </div>
      {aviso ? (
        <div role="alert" className="mt-1 text-[12px] leading-4 text-negative">
          {aviso}
        </div>
      ) : (
        p.nota && <div className="mt-1 text-[12px] leading-4 text-ink-3">{p.nota}</div>
      )}
    </div>
  );
}

/* ---------- Selector segmentado ---------- */
export function Opciones<T extends string | number>(p: {
  etiqueta?: string;
  aria?: string;
  opciones: { valor: T; texto: string; titulo?: string }[];
  valor: T | null;
  onChange: (v: T) => void;
  fuente?: string;
  ayuda?: ReactNode;
  vertical?: boolean;
  compacto?: boolean;
}) {
  return (
    <div>
      {p.etiqueta && (
        <div className="mb-1 flex min-h-5 items-center text-[13px] leading-5 text-ink-2">
          {p.etiqueta}
          {(p.fuente || p.ayuda) && <Info id={p.fuente}>{p.ayuda}</Info>}
        </div>
      )}
      <div
        role="radiogroup"
        aria-label={p.etiqueta ?? p.aria}
        className="grid gap-1 rounded-lg bg-raised p-1"
        style={p.vertical ? undefined : { gridTemplateColumns: `repeat(${p.opciones.length}, auto)` }}
      >
        {p.opciones.map((o) => {
          const activo = p.valor === o.valor;
          return (
            <button
              key={String(o.valor)}
              type="button"
              role="radio"
              aria-checked={activo}
              title={o.titulo}
              onClick={() => p.onChange(o.valor)}
              className={`h-7 rounded-md ${p.compacto ? "px-1 text-[12px]" : "px-2 text-[13px]"} whitespace-nowrap transition-colors duration-150 ${
                activo ? "bg-surface font-medium text-ink shadow-[0_0_0_1px_var(--line-2)]" : "text-ink-2 hover:text-ink"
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

/* ---------- Pestañas ---------- */
export const claseTab = (activo: boolean) =>
  `flex h-11 shrink-0 items-center px-3 text-[13px] whitespace-nowrap transition-colors duration-150 ${activo ? "font-medium text-ink shadow-[inset_0_-2px_0_var(--accent)]" : "text-ink-2 hover:text-ink"}`;

export function Pestanas<T extends string>(p: { aria: string; opciones: { valor: T; texto: string }[]; valor: T; onChange: (v: T) => void; children?: ReactNode }) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line pr-4">
      <div role="tablist" aria-label={p.aria} className="scroll-fino flex min-w-0 overflow-x-auto px-1">
        {p.opciones.map((o) => (
          <button key={o.valor} type="button" role="tab" aria-selected={p.valor === o.valor} onClick={() => p.onChange(o.valor)} className={claseTab(p.valor === o.valor)}>
            {o.texto}
          </button>
        ))}
      </div>
      {p.children}
    </div>
  );
}

export function Panel({ titulo, nota, children, className = "" }: { titulo?: ReactNode; nota?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-line bg-surface p-4 ${className}`}>
      {(titulo || nota) && (
        <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2">
          {titulo && <h2 className="flex items-center text-[14px] font-medium text-ink">{titulo}</h2>}
          {nota && <span className="text-[12px] text-ink-3">{nota}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

/** Indicador: etiqueta, cifra y una línea de contexto. */
export function Indicador({ etiqueta, valor, detalle, principal }: { etiqueta: ReactNode; valor: ReactNode; detalle?: ReactNode; principal?: boolean }) {
  return (
    <div className="min-w-0 rounded-xl border border-line bg-surface px-4 py-2">
      <div className="flex min-h-5 items-center text-[13px] text-ink-2">{etiqueta}</div>
      <div className={`num text-[24px] leading-8 font-medium whitespace-nowrap ${principal ? "text-accent" : "text-ink"}`}>{valor}</div>
      <div className="text-[12px] leading-4 text-ink-3">{detalle}</div>
    </div>
  );
}

export function Linea({ etiqueta, valor, fuente }: { etiqueta: ReactNode; valor: ReactNode; fuente?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line py-2 last:border-0">
      <span className="flex items-center text-[13px] text-ink-2">
        {etiqueta}
        {fuente && <Info id={fuente} />}
      </span>
      <span className="num text-right text-[13px] font-medium text-ink">{valor}</span>
    </div>
  );
}

export const boton = {
  primario:
    "inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-[13px] font-medium whitespace-nowrap text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-40",
  secundario:
    "inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-line-2 bg-surface px-3 text-[13px] whitespace-nowrap text-ink transition-colors duration-150 hover:bg-raised disabled:opacity-40",
  icono: "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-3 transition-colors duration-150 hover:bg-raised hover:text-ink",
};
