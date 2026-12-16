"use client";
import { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { claseTab } from "@/components/ui";

const PESTANAS = [
  { href: "/analisis/riesgo", texto: "Riesgo" },
  { href: "/analisis/van-tir", texto: "VAN y TIR" },
  { href: "/analisis/que-conviene", texto: "Qué conviene" },
];

export default function Analisis({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  return (
    <div className="flex flex-col md:h-full">
      <nav aria-label="Análisis" className="flex shrink-0 border-b border-line px-1">
        {PESTANAS.map((p) => (
          <Link key={p.href} href={p.href} aria-current={ruta === p.href ? "page" : undefined} className={claseTab(ruta === p.href)}>
            {p.texto}
          </Link>
        ))}
      </nav>
      <div className="min-h-0 flex-1 p-4">{children}</div>
    </div>
  );
}
