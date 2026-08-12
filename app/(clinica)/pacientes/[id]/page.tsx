import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  CalendarDays,
  FileText,
  Images,
  Pencil,
  Stethoscope,
} from "lucide-react";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { docTipoLabels } from "@/lib/validations/paciente";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { TabsPaciente } from "./tabs";
import { SubirImagenes } from "./subir-imagenes";
import { GaleriaPaciente, type ImagenGaleria } from "./galeria-paciente";

const BUCKET = "clinica-media";
const URL_EXPIRACION_SEGUNDOS = 60;

const CAMPOS_RESUMEN: Array<{
  campo:
    | "fecha_nacimiento"
    | "sexo"
    | "telefono"
    | "email"
    | "direccion"
    | "antecedentes";
  label: string;
}> = [
  { campo: "fecha_nacimiento", label: "Fecha de nacimiento" },
  { campo: "sexo", label: "Sexo" },
  { campo: "telefono", label: "Teléfono" },
  { campo: "email", label: "Correo" },
  { campo: "direccion", label: "Dirección" },
  { campo: "antecedentes", label: "Antecedentes" },
];

export default async function FichaPacientePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  const activa = tab ?? "resumen";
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
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">
            {paciente.nombres} {paciente.apellidos}
          </h1>
          <p className="text-muted-foreground text-sm uppercase">
            {docTipoLabels[paciente.doc_tipo as keyof typeof docTipoLabels] ??
              paciente.doc_tipo}{" "}
            {paciente.doc_numero}
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href={`/pacientes/${id}/editar`}>
            <Pencil />
            Editar
          </Link>
        </Button>
      </div>

      {paciente.alergias && (
        <div className="flex items-center gap-2 rounded-md border border-amber-500/50 bg-amber-500/10 px-4 py-2 text-sm text-amber-700 dark:text-amber-400">
          <AlertTriangle className="size-4 shrink-0" />
          <span>
            <strong>Alergias:</strong> {paciente.alergias}
          </span>
        </div>
      )}

      <TabsPaciente pacienteId={id} activa={activa} />

      {activa === "resumen" && (
        <dl className="grid gap-4 sm:grid-cols-2">
          {CAMPOS_RESUMEN.map(({ campo, label }) => (
            <div key={campo}>
              <dt className="text-muted-foreground text-xs">{label}</dt>
              <dd className="text-sm">
                {(paciente[campo] as string | null) ?? "—"}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {activa === "atenciones" && (
        <EmptyState
          icon={Stethoscope}
          title="Sin atenciones registradas"
          description="El registro de atenciones y el plan de tratamiento llegan en F4."
        />
      )}

      {activa === "imagenes" && (
        <ImagenesTab pacienteId={id} clinicaId={clinica_id} />
      )}

      {activa === "tratamientos" && (
        <EmptyState
          icon={Stethoscope}
          title="Sin tratamientos"
          description="El plan de tratamiento llega en F4."
        />
      )}

      {activa === "citas" && (
        <EmptyState
          icon={CalendarDays}
          title="Sin citas"
          description="La agenda llega en F5."
        />
      )}

      {activa === "recetas" && (
        <EmptyState
          icon={FileText}
          title="Sin recetas"
          description="La emisión de recetas llega en F6."
        />
      )}
    </div>
  );
}

async function ImagenesTab({
  pacienteId,
  clinicaId,
}: {
  pacienteId: string;
  clinicaId: string;
}) {
  const { supabase } = await getMiembroActual();

  const { data: filas } = await supabase
    .from("imagenes")
    .select("id, tipo, nombre, descripcion, storage_path, creada_en")
    .eq("paciente_id", pacienteId)
    .eq("clinica_id", clinicaId)
    .order("creada_en", { ascending: false });

  const imagenes: ImagenGaleria[] = [];
  for (const fila of filas ?? []) {
    const { data: signed } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(fila.storage_path, URL_EXPIRACION_SEGUNDOS);
    if (signed) {
      imagenes.push({
        id: fila.id,
        tipo: fila.tipo as ImagenGaleria["tipo"],
        nombre: fila.nombre,
        descripcion: fila.descripcion,
        url: signed.signedUrl,
        creadaEn: fila.creada_en,
      });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <SubirImagenes pacienteId={pacienteId} />
      {imagenes.length > 0 ? (
        <GaleriaPaciente imagenes={imagenes} />
      ) : (
        <EmptyState
          icon={Images}
          title="Sin imágenes"
          description="Sube la primera radiografía, foto o documento del paciente."
        />
      )}
    </div>
  );
}
