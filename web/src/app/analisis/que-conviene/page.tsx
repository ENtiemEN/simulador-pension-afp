"use client";
import { useRouter } from "next/navigation";
import { Optimizador } from "@/components/Optimizador";
import { useSim } from "@/components/SimProvider";

export default function QueConviene() {
  const { s, cargar } = useSim();
  const router = useRouter();
  return (
    <Optimizador
      s={s}
      onCargar={(n) => {
        cargar(n);
        router.push("/");
      }}
    />
  );
}
