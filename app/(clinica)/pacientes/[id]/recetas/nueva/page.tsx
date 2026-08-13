import Link from "next/link";
import { notFound } from "next/navigation";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { formatoFechaLarga } from "@/lib/fecha";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { RecetaForm } from "./receta-form";
import { FileText } from "lucide-react";

export default async function NuevaRecetaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ atencion?: string }>;
}) {
  const { id } = await params;
  const { atencion: atencionId } = await searchParams;
  const { clinica_id, supabase } = await getMiembroActual();

  const { data: paciente } = await supabase
    .from("pacientes")
    .select("nombres, apellidos")
    .eq("id", id)
    .eq("clinica_id", clinica_id)
    .is("eliminado_en", null)
    .maybeSingle();
  if (!paciente) notFound();

  if (!atencionId) {
    const { data: atenciones } = await supabase
      .from("atenciones")
      .select("id, fecha, motivo")
      .eq("paciente_id", id)
      .eq("clinica_id", clinica_id)
      .order("fecha", { ascending: false })
      .limit(20);

    return (
      <div className="flex flex-1 items-start justify-center pt-8">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle>Nueva receta</CardTitle>
            <CardDescription>
              Elige la atención desde la que se emite la receta.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {atenciones && atenciones.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {atenciones.map((a) => (
                  <li key={a.id}>
                    <Link
                      href={`/pacientes/${id}/recetas/nueva?atencion=${a.id}`}
                      className="flex flex-col rounded-lg border p-3 text-sm hover:bg-accent/50"
                    >
                      <span className="font-medium">{formatoFechaLarga(a.fecha)}</span>
                      {a.motivo && <span className="text-muted-foreground">{a.motivo}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={FileText}
                title="Sin atenciones"
                description="Primero registra una atención para poder emitir una receta."
              />
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  const { data: atencion } = await supabase
    .from("atenciones")
    .select("id")
    .eq("id", atencionId)
    .eq("paciente_id", id)
    .eq("clinica_id", clinica_id)
    .maybeSingle();
  if (!atencion) notFound();

  const { data: frecuentes } = await supabase
    .from("medicamentos_frecuentes")
    .select("nombre, presentacion, dosis, frecuencia, duracion")
    .eq("clinica_id", clinica_id)
    .order("nombre");

  return (
    <div className="flex flex-1 items-start justify-center pt-8 pb-8">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Nueva receta</CardTitle>
          <CardDescription>
            {paciente.nombres} {paciente.apellidos}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RecetaForm
            atencionId={atencion.id}
            pacienteId={id}
            frecuentes={frecuentes ?? []}
          />
        </CardContent>
      </Card>
    </div>
  );
}
