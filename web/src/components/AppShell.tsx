"use client";
import { ReactNode, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChartLine, Check, ChevronDown, Columns3, Download, FileSpreadsheet, FileText, Link2, RotateCcw, SlidersHorizontal } from "lucide-react";
import { exportar } from "@/reporte/exportar";
import { PRESETS } from "./presets";
import { SimProvider, useSim } from "./SimProvider";
import { boton, Opciones } from "./ui";

const RUTAS = [
  { href: "/", nombre: "Simulador", icono: SlidersHorizontal },
  { href: "/escenarios", nombre: "Escenarios", icono: Columns3 },
  { href: "/analisis", nombre: "Análisis", icono: ChartLine },
  { href: "/reporte", nombre: "Reporte", icono: FileText },
  { href: "/metodologia", nombre: "Metodología", icono: BookOpen },
] as const;

const ic = { size: 16, strokeWidth: 1.5 } as const;
const esActiva = (ruta: string, href: string) => (href === "/" ? ruta === "/" : ruta.startsWith(href));

function Marca() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden className="shrink-0">
      <path d="M2 17C9 17 14 13 18 3V17Z" fill="var(--accent)" />
      <rect x="2" y="17" width="16" height="1.5" fill="var(--ink)" />
    </svg>
  );
}

function Navegacion() {
  const ruta = usePathname();
  return (
    <>
      <aside className="hidden w-16 shrink-0 flex-col border-r border-line bg-surface md:flex xl:w-[200px]">
        <div className="flex h-14 items-center justify-center gap-2 border-b border-line xl:justify-start xl:px-5">
          <Marca />
          <span className="hidden text-[15px] font-medium xl:inline">Simulador AFP</span>
        </div>
        <nav aria-label="Secciones" className="space-y-1 p-3">
          {RUTAS.map(({ href, nombre, icono: I }) => {
            const activo = esActiva(ruta, href);
            return (
              <Link
                key={href}
                href={href}
                title={nombre}
                aria-current={activo ? "page" : undefined}
                className={`flex h-9 items-center justify-center gap-2.5 rounded-lg text-[13px] transition-colors duration-150 xl:justify-start xl:px-2.5 ${
                  activo ? "bg-raised font-medium text-ink" : "text-ink-2 hover:bg-raised/60 hover:text-ink"
                }`}
              >
                <I {...ic} className={activo ? "text-accent" : "text-ink-3"} />
                <span className="sr-only xl:not-sr-only">{nombre}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
      <nav aria-label="Secciones" className="order-last grid shrink-0 grid-cols-5 border-t border-line bg-surface md:hidden">
        {RUTAS.map(({ href, nombre, icono: I }) => {
          const activo = esActiva(ruta, href);
          return (
            <Link key={href} href={href} aria-current={activo ? "page" : undefined} className={`flex h-14 flex-col items-center justify-center gap-1 text-[11px] ${activo ? "font-medium text-accent" : "text-ink-2"}`}>
              <I size={20} strokeWidth={1.5} />
              {nombre}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

function Exportar() {
  const sim = useSim();
  const [abierto, setAbierto] = useState(false);
  const [estado, setEstado] = useState<"listo" | "generando" | "error">("listo");
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => !caja.current?.contains(e.target as Node) && setAbierto(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", esc);
    };
  }, [abierto]);
  const ir = async (f: "pdf" | "excel") => {
    setAbierto(false);
    setEstado("generando");
    try {
      await exportar(f, sim);
      setEstado("listo");
    } catch {
      setEstado("error");
    }
  };
  const item = "flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-[13px] text-ink hover:bg-raised";
  return (
    <div ref={caja} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={abierto} disabled={estado === "generando"} onClick={() => setAbierto((v) => !v)} className={boton.primario}>
        <Download {...ic} />
        <span className="hidden sm:inline">{estado === "generando" ? "Generando" : estado === "error" ? "No se pudo, reintentar" : "Exportar"}</span>
        <ChevronDown size={14} strokeWidth={1.5} />
      </button>
      {abierto && (
        <div role="menu" className="absolute right-0 z-40 mt-1 w-52 rounded-lg border border-line-2 bg-surface p-1 shadow-[0_8px_24px_rgba(31,27,22,0.1)]">
          <button role="menuitem" type="button" className={item} onClick={() => ir("pdf")}>
            <FileText {...ic} className="text-ink-3" />
            Reporte en PDF
          </button>
          <button role="menuitem" type="button" className={item} onClick={() => ir("excel")}>
            <FileSpreadsheet {...ic} className="text-ink-3" />
            Libro de Excel
          </button>
        </div>
      )}
    </div>
  );
}

function Superior() {
  const { base, modificado, cargarPreset, enlace } = useSim();
  const [copiado, setCopiado] = useState(false);
  const origen = PRESETS.find((p) => p.id === base)!;
  return (
    <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-surface px-4 py-2">
      <Opciones<string> aria="Escenario de referencia" valor={modificado ? null : base} onChange={cargarPreset} opciones={PRESETS.map((p) => ({ valor: p.id, texto: p.nombre, titulo: p.desc }))} />
      <div className="order-last flex w-full min-w-0 items-center gap-1 text-[13px] text-ink-3 md:order-none md:w-auto">
        <span className="truncate">{modificado ? `Personalizado, a partir de ${origen.nombre.toLowerCase()}` : origen.desc}</span>
        {modificado && (
          <button type="button" onClick={() => cargarPreset(base)} title={`Volver al escenario ${origen.nombre.toLowerCase()}`} className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-accent transition-colors duration-150 hover:bg-accent-soft">
            <RotateCcw size={14} strokeWidth={1.5} />
            Restablecer
          </button>
        )}
      </div>
      <div className="ml-auto flex items-center gap-1">
        <button
          type="button"
          aria-label="Copiar enlace a este escenario"
          title={copiado ? "Enlace copiado" : "Copiar enlace a este escenario"}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(enlace());
              setCopiado(true);
              setTimeout(() => setCopiado(false), 1600);
            } catch {}
          }}
          className={boton.icono}
        >
          {copiado ? <Check {...ic} className="text-accent" /> : <Link2 {...ic} />}
        </button>
        <Exportar />
      </div>
    </header>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SimProvider>
      <div className="flex h-dvh flex-col overflow-hidden md:flex-row">
        <Navegacion />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <Superior />
          <main className="scroll-fino min-h-0 flex-1 overflow-y-auto md:overflow-hidden">{children}</main>
        </div>
      </div>
    </SimProvider>
  );
}
