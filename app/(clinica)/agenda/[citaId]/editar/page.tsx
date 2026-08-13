import { notFound } from "next/navigation";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { fechaLimaDe, horaLima24 } from "@/lib/fecha";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CitaForm } from "../../cita-form";

export default async function EditarCitaPage({
  params,
}: {
  params: Promise<{ citaId: string }>;
}) {
  const { citaId } = await params;
  const { clinica_id, supabase } = await getMiembroActual();

  const { data: cita } = await supabase
    .from("citas")
    .select("id, paciente_id, odontologo_id, sede_id, inicio, fin, motivo, pacientes(nombres, apellidos)")
    .eq("id", citaId)
    .eq("clinica_id", clinica_id)
    .maybeSingle();

  if (!cita) notFound();

  const [{ data: pacientes }, { data: sedes }, { data: miembros }] = await Promise.all([
    supabase
      .from("pacientes")
      .select("id, nombres, apellidos")
      .eq("clinica_id", clinica_id)
      .is("eliminado_en", null)
      .order("nombres")
      .limit(200),
    supabase.from("sedes").select("id, nombre").eq("clinica_id", clinica_id),
    supabase
      .from("miembros")
      .select("user_id, nombre")
      .eq("clinica_id", clinica_id)
      .eq("activo", true),
  ]);

  const duracionMinutos = Math.round(
    (new Date(cita.fin).getTime() - new Date(cita.inicio).getTime()) / 60_000
  );
  const paciente = cita.pacientes as unknown as { nombres: string; apellidos: string } | null;

  return (
    <div className="flex flex-1 items-start justify-center pt-8">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Editar cita</CardTitle>
          <CardDescription>
            {paciente ? `${paciente.nombres} ${paciente.apellidos}` : "Paciente"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CitaForm
            citaId={cita.id}
            valoresIniciales={{
              pacienteId: cita.paciente_id,
              odontologoId: cita.odontologo_id,
              sedeId: cita.sede_id,
              fecha: fechaLimaDe(cita.inicio),
              horaInicio: horaLima24(cita.inicio),
              duracionMinutos: String(duracionMinutos),
              motivo: cita.motivo ?? "",
            }}
            pacientes={(pacientes ?? []).map((p) => ({
              id: p.id,
              nombre: `${p.nombres} ${p.apellidos}`,
            }))}
            sedes={(sedes ?? []).map((s) => ({ id: s.id, nombre: s.nombre }))}
            odontologos={(miembros ?? []).map((m) => ({ id: m.user_id, nombre: m.nombre }))}
          />
        </CardContent>
      </Card>
    </div>
  );
}
