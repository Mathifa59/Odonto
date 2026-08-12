"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { crearAtencionSchema } from "@/lib/validations/atencion";
import { tipoImagen } from "@/lib/validations/imagen";

export interface CrearAtencionState {
  error?: string;
}

const BUCKET = "clinica-media";

export async function crearAtencion(
  _prevState: CrearAtencionState,
  formData: FormData
): Promise<CrearAtencionState> {
  const parsed = crearAtencionSchema.safeParse({
    pacienteId: formData.get("pacienteId"),
    tratamientoId: formData.get("tratamientoId") || undefined,
    motivo: formData.get("motivo") || undefined,
    diagnostico: formData.get("diagnostico") || undefined,
    procedimiento: formData.get("procedimiento") || undefined,
    indicaciones: formData.get("indicaciones") || undefined,
    notasInternas: formData.get("notasInternas") || undefined,
    visiblePaciente: formData.get("visiblePaciente"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const { clinica_id, userId, supabase } = await getMiembroActual();

  const { data: paciente } = await supabase
    .from("pacientes")
    .select("id")
    .eq("id", parsed.data.pacienteId)
    .eq("clinica_id", clinica_id)
    .maybeSingle();
  if (!paciente) return { error: "Paciente no encontrado." };

  const { data: atencion, error: insertError } = await supabase
    .from("atenciones")
    .insert({
      clinica_id,
      paciente_id: parsed.data.pacienteId,
      tratamiento_id: parsed.data.tratamientoId || null,
      odontologo_id: userId,
      motivo: parsed.data.motivo || null,
      diagnostico: parsed.data.diagnostico || null,
      procedimiento: parsed.data.procedimiento || null,
      indicaciones: parsed.data.indicaciones || null,
      notas_internas: parsed.data.notasInternas || null,
      visible_paciente: parsed.data.visiblePaciente,
    })
    .select("id")
    .single();

  if (insertError || !atencion) {
    return { error: "No se pudo registrar la atención. Intenta de nuevo." };
  }

  const archivos = formData
    .getAll("archivos")
    .filter((f): f is File => f instanceof File && f.size > 0);
  const tipoArchivosParsed = tipoImagen.safeParse(formData.get("tipoArchivos"));

  for (const archivo of archivos) {
    const extension = archivo.name.split(".").pop() || "bin";
    const path = `${clinica_id}/${parsed.data.pacienteId}/${randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, archivo, { contentType: archivo.type });
    if (uploadError) continue;

    await supabase.from("imagenes").insert({
      clinica_id,
      paciente_id: parsed.data.pacienteId,
      atencion_id: atencion.id,
      tipo: tipoArchivosParsed.success ? tipoArchivosParsed.data : "foto",
      storage_path: path,
      nombre: archivo.name,
      visible_paciente: parsed.data.visiblePaciente,
      subida_por: userId,
    });
  }

  revalidatePath(`/pacientes/${parsed.data.pacienteId}`);
  redirect(`/pacientes/${parsed.data.pacienteId}?tab=atenciones`);
}
