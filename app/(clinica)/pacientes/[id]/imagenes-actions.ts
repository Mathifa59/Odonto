"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { subirImagenSchema } from "@/lib/validations/imagen";

export interface SubirImagenState {
  error?: string;
  success?: string;
}

const BUCKET = "clinica-media";
const URL_EXPIRACION_SEGUNDOS = 60;

export async function subirImagenes(
  _prevState: SubirImagenState,
  formData: FormData
): Promise<SubirImagenState> {
  const parsed = subirImagenSchema.safeParse({
    pacienteId: formData.get("pacienteId"),
    tipo: formData.get("tipo"),
    visiblePaciente: formData.get("visiblePaciente"),
    descripcion: formData.get("descripcion") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const archivos = formData
    .getAll("archivos")
    .filter((f): f is File => f instanceof File && f.size > 0);
  if (archivos.length === 0) {
    return { error: "Selecciona al menos un archivo." };
  }

  const { clinica_id, userId, supabase } = await getMiembroActual();

  const { data: paciente } = await supabase
    .from("pacientes")
    .select("id")
    .eq("id", parsed.data.pacienteId)
    .eq("clinica_id", clinica_id)
    .maybeSingle();
  if (!paciente) return { error: "Paciente no encontrado." };

  for (const archivo of archivos) {
    const extension = archivo.name.split(".").pop() || "bin";
    const path = `${clinica_id}/${parsed.data.pacienteId}/${randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, archivo, { contentType: archivo.type });
    if (uploadError) {
      return { error: `No se pudo subir "${archivo.name}".` };
    }

    const { error: insertError } = await supabase.from("imagenes").insert({
      clinica_id,
      paciente_id: parsed.data.pacienteId,
      tipo: parsed.data.tipo,
      storage_path: path,
      nombre: archivo.name,
      descripcion: parsed.data.descripcion || null,
      visible_paciente: parsed.data.visiblePaciente,
      subida_por: userId,
    });
    if (insertError) {
      await supabase.storage.from(BUCKET).remove([path]);
      return {
        error: `"${archivo.name}" se subió pero no se pudo guardar. Intenta de nuevo.`,
      };
    }
  }

  revalidatePath(`/pacientes/${parsed.data.pacienteId}`);
  return { success: `${archivos.length} archivo(s) subido(s).` };
}

export async function crearUrlDescarga(imagenId: string) {
  const { clinica_id, supabase } = await getMiembroActual();

  const { data: imagen } = await supabase
    .from("imagenes")
    .select("storage_path, nombre")
    .eq("id", imagenId)
    .eq("clinica_id", clinica_id)
    .maybeSingle();
  if (!imagen) return { error: "Imagen no encontrada." };

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(imagen.storage_path, URL_EXPIRACION_SEGUNDOS, {
      download: imagen.nombre,
    });
  if (error || !data) return { error: "No se pudo generar el enlace de descarga." };

  return { url: data.signedUrl };
}
