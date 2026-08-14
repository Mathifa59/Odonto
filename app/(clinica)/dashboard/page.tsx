import { CalendarDays, UserPlus, Stethoscope, CalendarX } from "lucide-react";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { hoyLima, rangoDiaLima } from "@/lib/fecha";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { CitaCard, type CitaResumen } from "../agenda/cita-card";

function rangoMesLima(fecha: string): { desde: Date; hasta: Date } {
  const [anio, mes] = fecha.split("-").map(Number);
  const desde = new Date(`${anio}-${String(mes).padStart(2, "0")}-01T00:00:00-05:00`);
  const hasta = new Date(desde);
  hasta.setUTCMonth(hasta.getUTCMonth() + 1);
  return { desde, hasta };
}

export default async function DashboardPage() {
  const { clinica_id, supabase } = await getMiembroActual();

  const hoy = hoyLima();
  const { desde: desdeHoy, hasta: hastaHoy } = rangoDiaLima(hoy);
  const { desde: desdeMes, hasta: hastaMes } = rangoMesLima(hoy);

  const [
    { data: miembros },
    { data: citasHoyFilas },
    { count: pacientesNuevos },
    { count: tratamientosEnCurso },
    { count: inasistencias },
  ] = await Promise.all([
    supabase.from("miembros").select("user_id, nombre").eq("clinica_id", clinica_id).eq("activo", true),
    supabase
      .from("citas")
      .select("id, inicio, fin, estado, motivo, paciente_id, odontologo_id, pacientes(nombres, apellidos)")
      .eq("clinica_id", clinica_id)
      .gte("inicio", desdeHoy.toISOString())
      .lt("inicio", hastaHoy.toISOString())
      .order("inicio", { ascending: true }),
    supabase
      .from("pacientes")
      .select("id", { count: "exact", head: true })
      .eq("clinica_id", clinica_id)
      .is("eliminado_en", null)
      .gte("creado_en", desdeMes.toISOString())
      .lt("creado_en", hastaMes.toISOString()),
    supabase
      .from("tratamientos")
      .select("id", { count: "exact", head: true })
      .eq("clinica_id", clinica_id)
      .eq("estado", "en_curso"),
    supabase
      .from("citas")
      .select("id", { count: "exact", head: true })
      .eq("clinica_id", clinica_id)
      .eq("estado", "no_asistio")
      .gte("inicio", desdeMes.toISOString())
      .lt("inicio", hastaMes.toISOString()),
  ]);

  const nombrePorUserId = new Map((miembros ?? []).map((m) => [m.user_id, m.nombre]));

  const citasHoy: CitaResumen[] = (citasHoyFilas ?? []).map((c) => {
    const paciente = c.pacientes as unknown as { nombres: string; apellidos: string } | null;
    return {
      id: c.id,
      inicio: c.inicio,
      fin: c.fin,
      estado: c.estado,
      motivo: c.motivo,
      pacienteId: c.paciente_id,
      pacienteNombre: paciente ? `${paciente.nombres} ${paciente.apellidos}` : "—",
      odontologoNombre: nombrePorUserId.get(c.odontologo_id) ?? "—",
    };
  });

  const stats = [
    { label: "Citas hoy", valor: citasHoy.length, icon: CalendarDays },
    { label: "Pacientes nuevos (mes)", valor: pacientesNuevos ?? 0, icon: UserPlus },
    { label: "Tratamientos en curso", valor: tratamientosEnCurso ?? 0, icon: Stethoscope },
    { label: "Inasistencias (mes)", valor: inasistencias ?? 0, icon: CalendarX },
  ];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">Panel</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, valor, icon: Icon }) => (
          <Card key={label}>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-muted-foreground text-sm font-medium">{label}</CardTitle>
              <Icon className="text-muted-foreground size-4" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">{valor}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="mb-3 text-sm font-medium">Citas de hoy</h2>
        {citasHoy.length > 0 ? (
          <div className="flex flex-col gap-3">
            {citasHoy.map((c) => (
              <CitaCard key={c.id} cita={c} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={CalendarDays}
            title="Sin citas para hoy"
            description="No hay citas agendadas para el día de hoy."
          />
        )}
      </div>
    </div>
  );
}
