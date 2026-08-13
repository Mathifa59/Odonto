"use client";

import Link from "next/link";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface OdontologoOpcion {
  userId: string;
  nombre: string;
}

export function AgendaControles({
  fecha,
  vista,
  odontologoId,
  odontologos,
}: {
  fecha: string;
  vista: "dia" | "semana";
  odontologoId?: string;
  odontologos: OdontologoOpcion[];
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <form className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="vista" value={vista} />
        <input
          type="date"
          name="fecha"
          defaultValue={fecha}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
          className="border-input h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
        />
        <select
          name="odontologo"
          defaultValue={odontologoId ?? ""}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
          className="border-input h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
        >
          <option value="">Todos los odontólogos</option>
          {odontologos.map((o) => (
            <option key={o.userId} value={o.userId}>
              {o.nombre}
            </option>
          ))}
        </select>
      </form>

      <div className="flex items-center gap-2">
        <div className="flex overflow-hidden rounded-md border">
          {(["dia", "semana"] as const).map((v) => (
            <Link
              key={v}
              href={`/agenda?${new URLSearchParams({ fecha, vista: v, ...(odontologoId && { odontologo: odontologoId }) })}`}
              className={cn(
                "px-3 py-1.5 text-sm font-medium",
                vista === v
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent/50"
              )}
            >
              {v === "dia" ? "Día" : "Semana"}
            </Link>
          ))}
        </div>
        <Button asChild size="sm">
          <Link href={`/agenda/nueva?fecha=${fecha}`}>
            <Plus />
            Nueva cita
          </Link>
        </Button>
      </div>
    </div>
  );
}
