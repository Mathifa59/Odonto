import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  CalendarDays,
  FileText,
  Images,
  Pencil,
  Plus,
  Stethoscope,
} from "lucide-react";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { formatoFechaLarga } from "@/lib/fecha";
import { docTipoLabels } from "@/lib/validations/paciente";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { TabsPaciente } from "./tabs";
import { SubirImagenes } from "./subir-imagenes";
import { GaleriaPaciente, type ImagenGaleria } from "./galeria-paciente";
import { TratamientoCard, type TratamientoResumen } from "./tratamiento-card";
import { FiltroPieza } from "./filtro-pieza";
import { VincularPortal } from "./vincular-portal";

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
  searchParams: Promise<{ tab?: string; pieza?: string }>;
}) {
  const { id } = await params;
  const { tab, pieza } = await searchParams;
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
        <div className="flex flex-col gap-6">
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
          <VincularPortal
            pacienteId={id}
            tieneAcceso={!!paciente.user_id}
            tieneCorreo={!!paciente.email}
          />
        </div>
      )}

      {activa === "atenciones" && (
        <AtencionesTab pacienteId={id} clinicaId={clinica_id} pieza={pieza} />
      )}

      {activa === "imagenes" && (
        <ImagenesTab pacienteId={id} clinicaId={clinica_id} />
      )}

      {activa === "tratamientos" && (
        <TratamientosTab pacienteId={id} clinicaId={clinica_id} />
      )}

      {activa === "citas" && (
        <EmptyState
          icon={CalendarDays}
          title="Sin citas"
          description="La agenda llega en F5."
        />
      )}

      {activa === "recetas" && (
        <RecetasTab pacienteId={id} clinicaId={clinica_id} />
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

async function AtencionesTab({
  pacienteId,
  clinicaId,
  pieza,
}: {
  pacienteId: string;
  clinicaId: string;
  pieza?: string;
}) {
  const { supabase } = await getMiembroActual();

  const { data: tratamientos } = await supabase
    .from("tratamientos")
    .select("id, titulo, pieza_dental")
    .eq("paciente_id", pacienteId)
    .eq("clinica_id", clinicaId);

  const piezas = Array.from(
    new Set((tratamientos ?? []).map((t) => t.pieza_dental).filter(Boolean))
  ) as string[];

  let query = supabase
    .from("atenciones")
    .select("id, fecha, motivo, diagnostico, procedimiento, tratamiento_id")
    .eq("paciente_id", pacienteId)
    .eq("clinica_id", clinicaId)
    .order("fecha", { ascending: false });

  if (pieza) {
    const idsConPieza = (tratamientos ?? [])
      .filter((t) => t.pieza_dental === pieza)
      .map((t) => t.id);
    query = query.in("tratamiento_id", idsConPieza.length > 0 ? idsConPieza : [""]);
  }

  const { data: atenciones } = await query;
  const tratamientosPorId = new Map((tratamientos ?? []).map((t) => [t.id, t]));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        {piezas.length > 0 ? (
          <FiltroPieza piezas={piezas} piezaActual={pieza} />
        ) : (
          <div />
        )}
        <Button asChild size="sm">
          <Link href={`/pacientes/${pacienteId}/atenciones/nueva`}>
            <Plus />
            Nueva atención
          </Link>
        </Button>
      </div>

      {atenciones && atenciones.length > 0 ? (
        <ol className="flex flex-col gap-3">
          {atenciones.map((a) => {
            const tratamiento = a.tratamiento_id
              ? tratamientosPorId.get(a.tratamiento_id)
              : null;
            return (
              <li key={a.id} className="rounded-lg border p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">
                    {new Date(a.fecha).toLocaleDateString("es-PE", {
                      dateStyle: "long",
                    })}
                  </p>
                  {tratamiento && (
                    <span className="bg-muted rounded px-2 py-0.5 text-xs">
                      {tratamiento.titulo}
                      {tratamiento.pieza_dental && ` · Pieza ${tratamiento.pieza_dental}`}
                    </span>
                  )}
                </div>
                {a.motivo && <p className="mt-1 text-sm">{a.motivo}</p>}
                {a.diagnostico && (
                  <p className="text-muted-foreground text-sm">
                    <strong>Diagnóstico:</strong> {a.diagnostico}
                  </p>
                )}
                {a.procedimiento && (
                  <p className="text-muted-foreground text-sm">
                    <strong>Procedimiento:</strong> {a.procedimiento}
                  </p>
                )}
                <Link
                  href={`/pacientes/${pacienteId}/recetas/nueva?atencion=${a.id}`}
                  className="text-primary mt-2 inline-block text-sm hover:underline"
                >
                  Emitir receta desde esta atención
                </Link>
              </li>
            );
          })}
        </ol>
      ) : (
        <EmptyState
          icon={Stethoscope}
          title={pieza ? "Sin atenciones para esta pieza" : "Sin atenciones registradas"}
          description="Registra la primera atención de este paciente."
          action={
            <Button asChild size="sm">
              <Link href={`/pacientes/${pacienteId}/atenciones/nueva`}>
                Nueva atención
              </Link>
            </Button>
          }
        />
      )}
    </div>
  );
}

async function RecetasTab({
  pacienteId,
  clinicaId,
}: {
  pacienteId: string;
  clinicaId: string;
}) {
  const { supabase } = await getMiembroActual();

  const { data: recetas } = await supabase
    .from("recetas")
    .select("id, fecha, indicaciones, pdf_path, receta_items(medicamento)")
    .eq("paciente_id", pacienteId)
    .eq("clinica_id", clinicaId)
    .order("fecha", { ascending: false });

  const conUrl = await Promise.all(
    (recetas ?? []).map(async (r) => {
      let url: string | null = null;
      if (r.pdf_path) {
        const { data: signed } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(r.pdf_path, URL_EXPIRACION_SEGUNDOS, {
            download: `receta-${r.id}.pdf`,
          });
        url = signed?.signedUrl ?? null;
      }
      const items = (r.receta_items as unknown as Array<{ medicamento: string }>) ?? [];
      return { ...r, url, items };
    })
  );

  return (
    <div className="flex flex-col gap-4">
      {conUrl.length > 0 ? (
        <ol className="flex flex-col gap-3">
          {conUrl.map((r) => (
            <li key={r.id} className="rounded-lg border p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">{formatoFechaLarga(r.fecha)}</p>
                {r.url && (
                  <a href={r.url} className="text-primary text-sm hover:underline">
                    Descargar PDF
                  </a>
                )}
              </div>
              <p className="text-muted-foreground mt-1 text-sm">
                {r.items.map((i) => i.medicamento).join(", ")}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState
          icon={FileText}
          title="Sin recetas"
          description="Emite una receta desde una atención registrada."
        />
      )}
    </div>
  );
}

async function TratamientosTab({
  pacienteId,
  clinicaId,
}: {
  pacienteId: string;
  clinicaId: string;
}) {
  const { supabase } = await getMiembroActual();

  const { data: tratamientos } = await supabase
    .from("tratamientos")
    .select("id, titulo, descripcion, pieza_dental, estado, sesiones_planeadas")
    .eq("paciente_id", pacienteId)
    .eq("clinica_id", clinicaId)
    .order("creado_en", { ascending: false });

  const { data: atenciones } = await supabase
    .from("atenciones")
    .select("tratamiento_id")
    .eq("paciente_id", pacienteId)
    .eq("clinica_id", clinicaId)
    .not("tratamiento_id", "is", null);

  const conteoPorTratamiento = new Map<string, number>();
  for (const a of atenciones ?? []) {
    if (!a.tratamiento_id) continue;
    conteoPorTratamiento.set(
      a.tratamiento_id,
      (conteoPorTratamiento.get(a.tratamiento_id) ?? 0) + 1
    );
  }

  const resumenes: TratamientoResumen[] = (tratamientos ?? []).map((t) => ({
    id: t.id,
    titulo: t.titulo,
    descripcion: t.descripcion,
    piezaDental: t.pieza_dental,
    estado: t.estado,
    sesionesPlaneadas: t.sesiones_planeadas,
    atencionesRegistradas: conteoPorTratamiento.get(t.id) ?? 0,
  }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button asChild size="sm">
          <Link href={`/pacientes/${pacienteId}/tratamientos/nuevo`}>
            <Plus />
            Nuevo tratamiento
          </Link>
        </Button>
      </div>

      {resumenes.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {resumenes.map((t) => (
            <TratamientoCard key={t.id} tratamiento={t} pacienteId={pacienteId} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Stethoscope}
          title="Sin tratamientos"
          description="Crea el primer plan de tratamiento de este paciente."
          action={
            <Button asChild size="sm">
              <Link href={`/pacientes/${pacienteId}/tratamientos/nuevo`}>
                Nuevo tratamiento
              </Link>
            </Button>
          }
        />
      )}
    </div>
  );
}
