import { Stethoscope } from "lucide-react";

import { getPacienteActual } from "@/lib/clinica/contexto-paciente";
import { estadoTratamientoLabels } from "@/lib/validations/tratamiento";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

interface TratamientoPortal {
  id: string;
  titulo: string;
  descripcion: string | null;
  pieza_dental: string | null;
  estado: string;
  sesiones_planeadas: number | null;
  odontologo_nombre: string | null;
  atenciones_registradas: number;
}

const colorEstado: Record<string, string> = {
  propuesto: "bg-muted text-muted-foreground",
  en_curso: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  finalizado: "bg-green-500/15 text-green-700 dark:text-green-500",
  cancelado: "bg-destructive/15 text-destructive",
};

export default async function PortalTratamientoPage() {
  const { id: pacienteId, supabase } = await getPacienteActual();

  const { data: tratamientosRaw } = await supabase
    .from("tratamientos_portal")
    .select(
      "id, titulo, descripcion, pieza_dental, estado, sesiones_planeadas, odontologo_nombre, atenciones_registradas"
    )
    .eq("paciente_id", pacienteId)
    .order("creado_en", { ascending: false });
  const tratamientos = tratamientosRaw as TratamientoPortal[] | null;

  if (!tratamientos || tratamientos.length === 0) {
    return (
      <EmptyState
        icon={Stethoscope}
        title="Sin tratamientos"
        description="Aquí verás tu plan de tratamiento cuando tu odontólogo lo registre."
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {tratamientos.map((t) => (
        <Card key={t.id}>
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle className="text-base">{t.titulo}</CardTitle>
              {t.pieza_dental && (
                <p className="text-muted-foreground text-xs">Pieza {t.pieza_dental}</p>
              )}
              {t.odontologo_nombre && (
                <p className="text-muted-foreground text-xs">Con {t.odontologo_nombre}</p>
              )}
            </div>
            <span
              className={cn(
                "rounded-md px-2 py-1 text-xs font-medium",
                colorEstado[t.estado as keyof typeof colorEstado] ?? colorEstado.propuesto
              )}
            >
              {estadoTratamientoLabels[t.estado as keyof typeof estadoTratamientoLabels] ??
                t.estado}
            </span>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {t.descripcion && <p className="text-sm">{t.descripcion}</p>}
            <p className="text-muted-foreground text-sm">
              {t.sesiones_planeadas
                ? `${t.atenciones_registradas} de ${t.sesiones_planeadas} sesiones`
                : `${t.atenciones_registradas} sesión(es) registrada(s)`}
            </p>
            {t.sesiones_planeadas && (
              <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
                <div
                  className="bg-primary h-full rounded-full"
                  style={{
                    width: `${Math.min(100, (t.atenciones_registradas / t.sesiones_planeadas) * 100)}%`,
                  }}
                />
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
