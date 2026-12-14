"use client";
import { useRouter } from "next/navigation";
import { Optimizador } from "@/components/Optimizador";
import { useSim } from "@/components/SimProvider";
import { VistaSimple } from "@/components/VistaJuego";

export default function Conviene() {
  const { s, cargar } = useSim();
  const router = useRouter();
  return (
    <VistaSimple ancho="max-w-[1400px]">
      <Optimizador
        s={s}
        onCargar={(n) => {
          cargar(n);
          router.push("/simulacion");
        }}
      />
    </VistaSimple>
  );
}
