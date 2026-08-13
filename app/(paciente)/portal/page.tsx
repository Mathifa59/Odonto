import Link from "next/link";
import { CalendarDays, Stethoscope } from "lucide-react";

import { getPacienteActual } from "@/lib/clinica/contexto-paciente";
import { formatoFechaLarga, formatoHoraLima } from "@/lib/fecha";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CitaProxima {
  id: string;
  inicio: string;
  fin: string;
  estado: string;
  motivo: string | null;
  sede_nombre: string;
  odontologo_nombre: string | null;
}

interface TratamientoResumenInicio {
  id: string;
  titulo: string;
  estado: string;
  sesiones_planeadas: number | null;
  atenciones_registradas: number;
}

export default async function PortalInicioPage() {
  const { id: pacienteId, nombres, supabase } = await getPacienteActual();

  const [{ data: proximaCitaRaw }, { data: tratamientosRaw }] = await Promise.all([
    supabase
      .from("citas_portal")
      .select("id, inicio, fin, estado, motivo, sede_nombre, odontologo_nombre")
      .eq("paciente_id", pacienteId)
      .in("estado", ["agendada", "confirmada"])
      .gte("inicio", new Date().toISOString())
      .order("inicio", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("tratamientos_portal")
      .select("id, titulo, estado, sesiones_planeadas, atenciones_registradas")
      .eq("paciente_id", pacienteId)
      .in("estado", ["propuesto", "en_curso"])
      .order("creado_en", { ascending: false }),
  ]);
  const proximaCita = proximaCitaRaw as CitaProxima | null;
  const tratamientos = tratamientosRaw as TratamientoResumenInicio[] | null;

  return (
    <>
      <h1 className="text-lg font-semibold">Hola, {nombres}</h1>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarDays className="size-4" />
            Próxima cita
          </CardTitle>
        </CardHeader>
        <CardContent>
          {proximaCita ? (
            <div className="flex flex-col gap-1 text-sm">
              <p className="font-medium">{formatoFechaLarga(proximaCita.inicio)}</p>
              <p className="text-muted-foreground">
                {formatoHoraLima(proximaCita.inicio)}–{formatoHoraLima(proximaCita.fin)} ·{" "}
                {proximaCita.sede_nombre}
              </p>
              {proximaCita.odontologo_nombre && (
                <p className="text-muted-foreground">Con {proximaCita.odontologo_nombre}</p>
              )}
              {proximaCita.motivo && <p>{proximaCita.motivo}</p>}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">No tienes citas próximas.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Stethoscope className="size-4" />
            Mi tratamiento
          </CardTitle>
        </CardHeader>
        <CardContent>
          {tratamientos && tratamientos.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {tratamientos.map((t) => (
                <li key={t.id}>
                  <p className="text-sm font-medium">{t.titulo}</p>
                  <p className="text-muted-foreground text-xs">
                    {t.sesiones_planeadas
                      ? `${t.atenciones_registradas} de ${t.sesiones_planeadas} sesiones`
                      : `${t.atenciones_registradas} sesión(es) registrada(s)`}
                  </p>
                  {t.sesiones_planeadas && (
                    <div className="bg-muted mt-1 h-1.5 w-full overflow-hidden rounded-full">
                      <div
                        className="bg-primary h-full rounded-full"
                        style={{
                          width: `${Math.min(100, (t.atenciones_registradas / t.sesiones_planeadas) * 100)}%`,
                        }}
                      />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">Sin tratamientos activos.</p>
          )}
        </CardContent>
      </Card>

      <Link href="/portal/atenciones" className="text-primary text-center text-sm hover:underline">
        Ver mi historial completo
      </Link>
    </>
  );
}
