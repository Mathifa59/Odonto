"use client";

import { useState, useTransition } from "react";

import { cambiarEstadoTratamiento } from "./tratamientos/actions";
import {
  estadoTratamiento,
  estadoTratamientoLabels,
} from "@/lib/validations/tratamiento";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface TratamientoResumen {
  id: string;
  titulo: string;
  descripcion: string | null;
  piezaDental: string | null;
  estado: string;
  sesionesPlaneadas: number | null;
  atencionesRegistradas: number;
}

const colorEstado: Record<string, string> = {
  propuesto: "bg-muted text-muted-foreground",
  en_curso: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  finalizado: "bg-green-500/15 text-green-700 dark:text-green-500",
  cancelado: "bg-destructive/15 text-destructive",
};

export function TratamientoCard({
  tratamiento,
  pacienteId,
}: {
  tratamiento: TratamientoResumen;
  pacienteId: string;
}) {
  const [, startTransition] = useTransition();
  const [estado, setEstado] = useState(tratamiento.estado);
  const [error, setError] = useState<string | null>(null);

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle className="text-base">{tratamiento.titulo}</CardTitle>
          {tratamiento.piezaDental && (
            <p className="text-muted-foreground text-xs">
              Pieza {tratamiento.piezaDental}
            </p>
          )}
        </div>
        <select
          value={estado}
          onChange={(e) => {
            const nuevo = e.target.value;
            setEstado(nuevo);
            setError(null);
            startTransition(async () => {
              const res = await cambiarEstadoTratamiento(
                tratamiento.id,
                pacienteId,
                nuevo
              );
              if (res.error) {
                setError(res.error);
                setEstado(tratamiento.estado);
              }
            });
          }}
          className={cn(
            "rounded-md border-0 px-2 py-1 text-xs font-medium outline-none",
            colorEstado[estado] ?? colorEstado.propuesto
          )}
        >
          {estadoTratamiento.options.map((value) => (
            <option key={value} value={value}>
              {estadoTratamientoLabels[value]}
            </option>
          ))}
        </select>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {tratamiento.descripcion && (
          <p className="text-sm">{tratamiento.descripcion}</p>
        )}
        <p className="text-muted-foreground text-sm">
          {tratamiento.sesionesPlaneadas
            ? `${tratamiento.atencionesRegistradas} de ${tratamiento.sesionesPlaneadas} sesiones`
            : `${tratamiento.atencionesRegistradas} atención${tratamiento.atencionesRegistradas === 1 ? "" : "es"} registrada${tratamiento.atencionesRegistradas === 1 ? "" : "s"}`}
        </p>
        {tratamiento.sesionesPlaneadas && (
          <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
            <div
              className="bg-primary h-full rounded-full transition-all"
              style={{
                width: `${Math.min(100, (tratamiento.atencionesRegistradas / tratamiento.sesionesPlaneadas) * 100)}%`,
              }}
            />
          </div>
        )}
        {error && <p className="text-destructive text-xs">{error}</p>}
      </CardContent>
    </Card>
  );
}
