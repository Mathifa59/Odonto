import { notFound } from "next/navigation";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EditarPacienteForm } from "./editar-form";

export default async function EditarPacientePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { clinica_id, supabase } = await getMiembroActual();

  const { data: paciente } = await supabase
    .from("pacientes")
    .select("*")
    .eq("id", id)
    .eq("clinica_id", clinica_id)
    .is("eliminado_en", null)
    .maybeSingle();

  if (!paciente) notFound();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">
        Editar a {paciente.nombres} {paciente.apellidos}
      </h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Datos del paciente</CardTitle>
        </CardHeader>
        <CardContent>
          <EditarPacienteForm
            pacienteId={id}
            valoresIniciales={{
              docTipo: paciente.doc_tipo,
              docNumero: paciente.doc_numero,
              nombres: paciente.nombres,
              apellidos: paciente.apellidos,
              fechaNacimiento: paciente.fecha_nacimiento ?? "",
              sexo: paciente.sexo ?? undefined,
              telefono: paciente.telefono ?? "",
              email: paciente.email ?? "",
              direccion: paciente.direccion ?? "",
              alergias: paciente.alergias ?? "",
              antecedentes: paciente.antecedentes ?? "",
              notasInternas: paciente.notas_internas ?? "",
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
