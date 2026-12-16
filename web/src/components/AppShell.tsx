"use client";
import { ReactNode, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Bookmark, Check, ChevronDown, Columns3, Download, FileSpreadsheet, FileText, LayoutTemplate, Link2, Pencil, SlidersHorizontal, Undo2 } from "lucide-react";
import { exportar } from "@/reporte/exportar";
import { PRESETS } from "./presets";
import { SimProvider, useSim } from "./SimProvider";
import { boton } from "./ui";

const RUTAS = [
  { href: "/", nombre: "Simulador", icono: SlidersHorizontal },
  { href: "/escenarios", nombre: "Escenarios", icono: Columns3 },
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
      <nav aria-label="Secciones" className="order-last grid shrink-0 grid-cols-4 border-t border-line bg-surface md:hidden">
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

/** Botón que abre un menú; se cierra al elegir, al pulsar fuera o con Escape. */
function Menu({ boton: contenido, clase, deshabilitado, children }: { boton: ReactNode; clase: string; deshabilitado?: boolean; children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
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
  return (
    <div ref={caja} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={abierto} disabled={deshabilitado} onClick={() => setAbierto((v) => !v)} className={clase}>
        {contenido}
        <ChevronDown size={14} strokeWidth={1.5} />
      </button>
      {abierto && (
        <div role="menu" onClick={() => setAbierto(false)} className="absolute right-0 z-40 mt-1 w-64 rounded-lg border border-line-2 bg-surface p-1 shadow-[0_8px_24px_rgba(31,27,22,0.1)]">
          {children}
        </div>
      )}
    </div>
  );
}

const item = "flex min-h-9 w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[13px] text-ink hover:bg-raised";

function Exportar() {
  const { s, nombre, elegidos } = useSim();
  const [estado, setEstado] = useState<"listo" | "generando" | "error">("listo");
  const ir = async (f: "pdf" | "excel") => {
    setEstado("generando");
    try {
      await exportar(f, { s, nombre, elegidos });
      setEstado("listo");
    } catch {
      setEstado("error");
    }
  };
  return (
    <Menu
      clase={boton.primario}
      deshabilitado={estado === "generando"}
      boton={
        <>
          <Download {...ic} />
          <span className="hidden sm:inline">{estado === "generando" ? "Generando" : estado === "error" ? "No se pudo, reintentar" : "Exportar"}</span>
        </>
      }
    >
      <button role="menuitem" type="button" className={item} onClick={() => ir("pdf")}>
        <FileText {...ic} className="text-ink-3" />
        Reporte en PDF
      </button>
      <button role="menuitem" type="button" className={item} onClick={() => ir("excel")}>
        <FileSpreadsheet {...ic} className="text-ink-3" />
        Libro de Excel
      </button>
    </Menu>
  );
}

function Nombre() {
  const { nombre, setNombre } = useSim();
  const [borrador, setBorrador] = useState<string | null>(null);
  const texto = borrador ?? nombre;
  return (
    <label className="group flex h-9 min-w-0 items-center gap-1 rounded-lg border border-transparent px-2 focus-within:border-accent hover:border-line-2">
      <input
        aria-label="Nombre de la simulación"
        value={texto}
        maxLength={30}
        onChange={(e) => setBorrador(e.target.value)}
        onBlur={() => {
          if (borrador !== null) setNombre(borrador);
          setBorrador(null);
        }}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="max-w-[30ch] min-w-16 [field-sizing:content] bg-transparent text-[15px] font-medium focus-visible:outline-none"
      />
      <Pencil size={14} strokeWidth={1.5} className="shrink-0 text-ink-3" />
    </label>
  );
}

function Superior() {
  const { cargar, anterior, deshacer, guardar, enlace } = useSim();
  const [copiado, setCopiado] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const avisar = (f: (v: boolean) => void) => {
    f(true);
    setTimeout(() => f(false), 1600);
  };
  return (
    <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-line bg-surface px-3 py-2">
      <Nombre />
      {anterior && (
        <button type="button" onClick={deshacer} title={`Volver a ${anterior.nombre}`} className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-[13px] text-accent transition-colors duration-150 hover:bg-accent-soft">
          <Undo2 size={14} strokeWidth={1.5} />
          Deshacer
        </button>
      )}
      <div className="ml-auto flex items-center gap-1.5">
        <button
          type="button"
          aria-label="Copiar enlace a esta simulación"
          title={copiado ? "Enlace copiado" : "Copiar enlace a esta simulación"}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(enlace());
              avisar(setCopiado);
            } catch {}
          }}
          className={boton.icono}
        >
          {copiado ? <Check {...ic} className="text-accent" /> : <Link2 {...ic} />}
        </button>
        <Menu
          clase={boton.secundario}
          boton={
            <>
              <LayoutTemplate {...ic} className="text-ink-3" />
              <span className="hidden sm:inline">Plantillas</span>
            </>
          }
        >
          {PRESETS.map((p) => (
            <button key={p.id} role="menuitem" type="button" aria-label={`Plantilla ${p.nombre}`} className={item} onClick={() => cargar(p.s, p.nombre)}>
              <span>
                {p.nombre}
                <span className="block text-[12px] leading-4 text-ink-3">{p.desc}</span>
              </span>
            </button>
          ))}
        </Menu>
        <button
          type="button"
          aria-label="Guardar"
          title="Guardar para comparar en Escenarios"
          onClick={() => {
            guardar();
            avisar(setGuardado);
          }}
          className={boton.secundario}
        >
          {guardado ? <Check {...ic} className="text-accent" /> : <Bookmark {...ic} className="text-ink-3" />}
          <span className="hidden sm:inline">{guardado ? "Guardado" : "Guardar"}</span>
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
