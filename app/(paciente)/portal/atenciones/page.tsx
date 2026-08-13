import { Stethoscope } from "lucide-react";

import { getPacienteActual } from "@/lib/clinica/contexto-paciente";
import { formatoFechaLarga } from "@/lib/fecha";
import { EmptyState } from "@/components/ui/empty-state";

interface AtencionPortal {
  id: string;
  fecha: string;
  motivo: string | null;
  diagnostico: string | null;
  procedimiento: string | null;
  indicaciones: string | null;
  odontologo_nombre: string | null;
}

export default async function PortalAtencionesPage() {
  const { id: pacienteId, supabase } = await getPacienteActual();

  const { data: atencionesRaw } = await supabase
    .from("atenciones_portal")
    .select("id, fecha, motivo, diagnostico, procedimiento, indicaciones, odontologo_nombre")
    .eq("paciente_id", pacienteId)
    .order("fecha", { ascending: false });
  const atenciones = atencionesRaw as AtencionPortal[] | null;

  if (!atenciones || atenciones.length === 0) {
    return (
      <EmptyState
        icon={Stethoscope}
        title="Sin atenciones"
        description="Aquí verás el historial de tus atenciones registradas."
      />
    );
  }

  return (
    <ol className="flex flex-col gap-3">
      {atenciones.map((a) => (
        <li key={a.id} className="rounded-lg border p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">{formatoFechaLarga(a.fecha)}</p>
            {a.odontologo_nombre && (
              <span className="text-muted-foreground text-xs">{a.odontologo_nombre}</span>
            )}
          </div>
          {a.motivo && <p className="mt-1 text-sm">{a.motivo}</p>}
          {a.diagnostico && (
            <p className="text-muted-foreground text-sm">
              <strong>Diagnóstico:</strong> {a.diagnostico}
            </p>
          )}
          {a.procedimiento && (
            <p className="text-muted-foreground text-sm">
              <strong>Procedimiento:</strong> {a.procedimiento}
            </p>
          )}
          {a.indicaciones && (
            <p className="text-muted-foreground text-sm">
              <strong>Indicaciones:</strong> {a.indicaciones}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
