"use client";
import { ReactNode, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Calculator, Check, Columns3, Download, FileText, Link2, ListOrdered, SlidersHorizontal, TrendingUp } from "lucide-react";
import { SimProvider, useSim } from "./SimProvider";
import { Animado, miles, pct, soles } from "./ui";

export const RUTAS = [
  { href: "/", nombre: "Resumen", icono: FileText },
  { href: "/simulacion", nombre: "Simulación", icono: SlidersHorizontal },
  { href: "/escenarios", nombre: "Escenarios", icono: Columns3 },
  { href: "/conviene", nombre: "Qué conviene", icono: ListOrdered },
  { href: "/riesgo", nombre: "Riesgo", icono: TrendingUp },
  { href: "/proyecto", nombre: "VAN y TIR", icono: Calculator },
  { href: "/supuestos", nombre: "Supuestos y fuentes", icono: BookOpen },
] as const;

const ic = { size: 16, strokeWidth: 1.5 } as const;

function Lateral() {
  const ruta = usePathname();
  const { enlace, csv } = useSim();
  const [copiado, setCopiado] = useState(false);
  return (
    <aside className="hidden w-[232px] shrink-0 flex-col border-r border-line bg-surface md:flex">
      <div className="flex h-14 items-center border-b border-line px-5">
        <span className="text-[15px] font-medium text-ink">Mi pensión AFP</span>
      </div>
      <nav className="flex-1 space-y-0.5 p-3">
        {RUTAS.map((r) => {
          const activo = ruta === r.href;
          const I = r.icono;
          return (
            <Link
              key={r.href}
              href={r.href}
              className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors duration-150 ${
                activo ? "bg-raised text-ink shadow-[inset_0_0_0_1px_var(--line)]" : "text-ink-2 hover:bg-raised/60 hover:text-ink"
              }`}
            >
              <I {...ic} className={activo ? "text-accent" : "text-ink-3"} />
              {r.nombre}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-0.5 border-t border-line p-3">
        <button
          onClick={() => {
            navigator.clipboard?.writeText(enlace());
            setCopiado(true);
            setTimeout(() => setCopiado(false), 1600);
          }}
          className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-ink-2 transition-colors duration-150 hover:bg-raised/60 hover:text-ink"
        >
          {copiado ? <Check {...ic} className="text-accent" /> : <Link2 {...ic} className="text-ink-3" />}
          {copiado ? "Enlace copiado" : "Copiar enlace"}
        </button>
        <button onClick={csv} className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-ink-2 transition-colors duration-150 hover:bg-raised/60 hover:text-ink">
          <Download {...ic} className="text-ink-3" />
          Descargar CSV
        </button>
        <div className="px-2.5 pt-2 font-mono text-[11px] leading-4 text-ink-3">FEGP · UNMSM · 2026</div>
      </div>
    </aside>
  );
}

function Superior() {
  const ruta = usePathname();
  const { r, s, preset } = useSim();
  const actual = RUTAS.find((x) => x.href === ruta);
  const es95 = s.modalidad === "retiro-95";
  const Cifra = ({ etiqueta, children, acento }: { etiqueta: string; children: ReactNode; acento?: boolean }) => (
    <div className="text-right">
      <div className="text-[11px] text-ink-3">{etiqueta}</div>
      <div className={`num font-mono text-[14px] leading-5 ${acento ? "text-accent" : "text-ink"}`}>{children}</div>
    </div>
  );
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-6 border-b border-line bg-paper px-6">
      <div className="flex min-w-0 items-baseline gap-3">
        <h1 className="truncate text-[15px] font-medium text-ink">{actual?.nombre ?? "Mi pensión AFP"}</h1>
        <span className="hidden truncate font-mono text-[11px] text-ink-3 lg:inline">{preset ?? "Escenario personalizado"}</span>
      </div>
      <div className="flex shrink-0 gap-6">
        <Cifra etiqueta={es95 ? "Pago único" : "Pensión al mes"} acento>
          <Animado valor={es95 ? r.pagoUnico : r.pensionMensual} formato={soles} />
        </Cifra>
        <div className="hidden sm:block">
          <Cifra etiqueta={`Fondo a los ${s.edadJubilacion}`}>
            <Animado valor={r.fondoJubilacion} formato={miles} />
          </Cifra>
        </div>
        <div className="hidden sm:block">
          <Cifra etiqueta="TIR real">{r.evaluacion.tir === null ? "—" : pct(r.evaluacion.tir, 1)}</Cifra>
        </div>
      </div>
    </header>
  );
}

function PestanasMovil() {
  const ruta = usePathname();
  return (
    <nav className="scroll-fino flex shrink-0 gap-1 overflow-x-auto border-b border-line bg-surface px-3 py-2 md:hidden">
      {RUTAS.map((r) => (
        <Link key={r.href} href={r.href} className={`h-8 shrink-0 rounded-md px-3 text-[13px] leading-8 ${ruta === r.href ? "bg-raised text-ink" : "text-ink-2"}`}>
          {r.nombre}
        </Link>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SimProvider>
      <div className="flex h-dvh overflow-hidden">
        <Lateral />
        <div className="flex min-w-0 flex-1 flex-col">
          <PestanasMovil />
          <Superior />
          <main className="min-h-0 flex-1">{children}</main>
        </div>
      </div>
    </SimProvider>
  );
}
