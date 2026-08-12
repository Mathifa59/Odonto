import { notFound } from "next/navigation";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AtencionForm } from "./atencion-form";

export default async function NuevaAtencionPage({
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

  const { data: tratamientos } = await supabase
    .from("tratamientos")
    .select("id, titulo")
    .eq("paciente_id", id)
    .eq("clinica_id", clinica_id)
    .in("estado", ["propuesto", "en_curso"])
    .order("creado_en", { ascending: false });

  return (
    <div className="flex flex-1 items-start justify-center pt-8">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Nueva atención</CardTitle>
          <CardDescription>
            {paciente.nombres} {paciente.apellidos}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AtencionForm pacienteId={id} tratamientos={tratamientos ?? []} />
        </CardContent>
      </Card>
    </div>
  );
}
