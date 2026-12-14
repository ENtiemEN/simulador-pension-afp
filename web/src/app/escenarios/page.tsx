"use client";
import { useRouter } from "next/navigation";
import { Comparador } from "@/components/Comparador";
import { useSim } from "@/components/SimProvider";
import { VistaSimple } from "@/components/VistaJuego";

export default function Escenarios() {
  const { s, cargar } = useSim();
  const router = useRouter();
  return (
    <VistaSimple ancho="max-w-[1400px]">
      <Comparador
        s={s}
        onCargar={(n) => {
          cargar(n);
          router.push("/simulacion");
        }}
      />
    </VistaSimple>
  );
}
