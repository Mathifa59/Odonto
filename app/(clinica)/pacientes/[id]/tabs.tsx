import Link from "next/link";

import { cn } from "@/lib/utils";

const TABS = [
  { value: "resumen", label: "Resumen" },
  { value: "atenciones", label: "Atenciones" },
  { value: "imagenes", label: "Imágenes" },
  { value: "tratamientos", label: "Tratamientos" },
  { value: "citas", label: "Citas" },
  { value: "recetas", label: "Recetas" },
] as const;

export function TabsPaciente({
  pacienteId,
  activa,
}: {
  pacienteId: string;
  activa: string;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b">
      {TABS.map((tab) => (
        <Link
          key={tab.value}
          href={
            tab.value === "resumen"
              ? `/pacientes/${pacienteId}`
              : `/pacientes/${pacienteId}?tab=${tab.value}`
          }
          className={cn(
            "shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition-colors",
            activa === tab.value
              ? "border-primary text-foreground"
              : "text-muted-foreground hover:text-foreground border-transparent"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
