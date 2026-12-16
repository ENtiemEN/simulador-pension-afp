import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

const sans = Instrument_Sans({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Simulador de pensión AFP",
  description:
    "Proyecta el fondo y la pensión de un afiliado a la AFP según su sueldo, años de aporte, lagunas, aumentos, tasa de interés e inflación. Compara escenarios y exporta el reporte en PDF o Excel.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${sans.variable} antialiased`}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
