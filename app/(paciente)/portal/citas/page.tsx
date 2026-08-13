import { CalendarDays } from "lucide-react";

import { getPacienteActual } from "@/lib/clinica/contexto-paciente";
import { formatoFechaLarga, formatoHoraLima } from "@/lib/fecha";
import { estadoCitaLabels } from "@/lib/validations/cita";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

const colorEstado: Record<string, string> = {
  agendada: "bg-muted text-muted-foreground",
  confirmada: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  atendida: "bg-green-500/15 text-green-700 dark:text-green-500",
  no_asistio: "bg-destructive/15 text-destructive",
  cancelada: "bg-destructive/15 text-destructive",
};

interface CitaPortal {
  id: string;
  inicio: string;
  fin: string;
  estado: string;
  motivo: string | null;
  sede_nombre: string;
  odontologo_nombre: string | null;
}

export default async function PortalCitasPage() {
  const { id: pacienteId, supabase } = await getPacienteActual();

  const { data: citasRaw } = await supabase
    .from("citas_portal")
    .select("id, inicio, fin, estado, motivo, sede_nombre, odontologo_nombre")
    .eq("paciente_id", pacienteId)
    .order("inicio", { ascending: false });
  const citas = citasRaw as CitaPortal[] | null;

  if (!citas || citas.length === 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="Sin citas"
        description="Aquí verás tus citas agendadas."
      />
    );
  }

  const ahora = new Date().toISOString();
  const proximas = citas.filter((c) => c.inicio >= ahora).reverse();
  const pasadas = citas.filter((c) => c.inicio < ahora);

  return (
    <div className="flex flex-col gap-6">
      {proximas.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-muted-foreground text-sm font-medium">Próximas</h2>
          {proximas.map((c) => (
            <CitaItem key={c.id} cita={c} />
          ))}
        </section>
      )}
      {pasadas.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-muted-foreground text-sm font-medium">Historial</h2>
          {pasadas.map((c) => (
            <CitaItem key={c.id} cita={c} />
          ))}
        </section>
      )}
    </div>
  );
}

function CitaItem({
  cita,
}: {
  cita: {
    id: string;
    inicio: string;
    fin: string;
    estado: string;
    motivo: string | null;
    sede_nombre: string;
    odontologo_nombre: string | null;
  };
}) {
  return (
    <div className="rounded-lg border p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">{formatoFechaLarga(cita.inicio)}</p>
        <span
          className={cn(
            "rounded px-2 py-0.5 text-xs font-medium",
            colorEstado[cita.estado as keyof typeof colorEstado] ?? colorEstado.agendada
          )}
        >
          {estadoCitaLabels[cita.estado as keyof typeof estadoCitaLabels] ?? cita.estado}
        </span>
      </div>
      <p className="text-muted-foreground text-sm">
        {formatoHoraLima(cita.inicio)}–{formatoHoraLima(cita.fin)} · {cita.sede_nombre}
      </p>
      {cita.odontologo_nombre && (
        <p className="text-muted-foreground text-sm">Con {cita.odontologo_nombre}</p>
      )}
      {cita.motivo && <p className="mt-1 text-sm">{cita.motivo}</p>}
    </div>
  );
}
