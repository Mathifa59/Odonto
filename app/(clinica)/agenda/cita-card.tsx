"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Pencil, Stethoscope } from "lucide-react";

import { cambiarEstadoCita, convertirCitaEnAtencion } from "./actions";
import { estadoCita, estadoCitaLabels } from "@/lib/validations/cita";
import { formatoHoraLima } from "@/lib/fecha";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface CitaResumen {
  id: string;
  inicio: string;
  fin: string;
  estado: string;
  motivo: string | null;
  pacienteId: string;
  pacienteNombre: string;
  odontologoNombre: string;
}

const colorEstado: Record<string, string> = {
  agendada: "bg-muted text-muted-foreground",
  confirmada: "bg-blue-500/15 text-blue-700 dark:text-blue-400",
  atendida: "bg-green-500/15 text-green-700 dark:text-green-500",
  no_asistio: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  cancelada: "bg-destructive/15 text-destructive line-through",
};

export function CitaCard({ cita, compacta }: { cita: CitaResumen; compacta?: boolean }) {
  const [, startTransition] = useTransition();
  const [estado, setEstado] = useState(cita.estado);
  const [error, setError] = useState<string | null>(null);
  const [pendingConvertir, startConvertir] = useTransition();

  return (
    <div
      className={cn(
        "flex flex-col gap-1.5 rounded-lg border p-3",
        compacta && "gap-1 p-2"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={cn("text-sm font-medium", compacta && "text-xs")}>
          {formatoHoraLima(cita.inicio)}–{formatoHoraLima(cita.fin)}
        </span>
        <select
          value={estado}
          onChange={(e) => {
            const nuevo = e.target.value;
            setEstado(nuevo);
            setError(null);
            startTransition(async () => {
              const res = await cambiarEstadoCita(cita.id, nuevo);
              if (res.error) {
                setError(res.error);
                setEstado(cita.estado);
              }
            });
          }}
          className={cn(
            "rounded-md border-0 px-1.5 py-0.5 text-xs font-medium outline-none",
            colorEstado[estado] ?? colorEstado.agendada
          )}
        >
          {estadoCita.options.map((value) => (
            <option key={value} value={value}>
              {estadoCitaLabels[value]}
            </option>
          ))}
        </select>
      </div>
      <Link
        href={`/pacientes/${cita.pacienteId}`}
        className={cn("font-medium hover:underline", compacta ? "text-xs" : "text-sm")}
      >
        {cita.pacienteNombre}
      </Link>
      {!compacta && (
        <>
          <p className="text-muted-foreground text-xs">{cita.odontologoNombre}</p>
          {cita.motivo && <p className="text-sm">{cita.motivo}</p>}
          <div className="flex flex-wrap gap-2">
            {estado !== "cancelada" && estado !== "atendida" && (
              <>
                <Button asChild size="sm" variant="outline">
                  <Link href={`/agenda/${cita.id}/editar`}>
                    <Pencil />
                    Mover
                  </Link>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={pendingConvertir}
                  onClick={() =>
                    startConvertir(async () => {
                      await convertirCitaEnAtencion(cita.id);
                    })
                  }
                >
                  <Stethoscope />
                  {pendingConvertir ? "Convirtiendo..." : "Convertir en atención"}
                </Button>
              </>
            )}
          </div>
        </>
      )}
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}
