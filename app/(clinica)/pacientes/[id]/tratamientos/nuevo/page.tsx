import { notFound } from "next/navigation";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TratamientoForm } from "./tratamiento-form";

export default async function NuevoTratamientoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { clinica_id, supabase } = await getMiembroActual();

  const { data: paciente } = await supabase
    .from("pacientes")
    .select("nombres, apellidos")
    .eq("id", id)
    .eq("clinica_id", clinica_id)
    .is("eliminado_en", null)
    .maybeSingle();

  if (!paciente) notFound();

  return (
    <div className="flex flex-1 items-start justify-center pt-8">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Nuevo tratamiento</CardTitle>
          <CardDescription>
            {paciente.nombres} {paciente.apellidos}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TratamientoForm pacienteId={id} />
        </CardContent>
      </Card>
    </div>
  );
}
