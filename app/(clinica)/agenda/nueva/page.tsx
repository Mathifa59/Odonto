import { getMiembroActual } from "@/lib/clinica/contexto";
import { hoyLima } from "@/lib/fecha";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CitaForm } from "../cita-form";

export default async function NuevaCitaPage({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string }>;
}) {
  const { fecha } = await searchParams;
  const { clinica_id, supabase } = await getMiembroActual();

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

  return (
    <div className="flex flex-1 items-start justify-center pt-8">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Nueva cita</CardTitle>
          <CardDescription>Agenda una cita para un paciente.</CardDescription>
        </CardHeader>
        <CardContent>
          <CitaForm
            valoresIniciales={{ fecha: fecha ?? hoyLima() }}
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
