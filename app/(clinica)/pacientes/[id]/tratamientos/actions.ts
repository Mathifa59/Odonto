"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { crearTratamientoSchema, estadoTratamiento } from "@/lib/validations/tratamiento";

export interface TratamientoActionState {
  error?: string;
}

export async function crearTratamiento(
  _prevState: TratamientoActionState,
  formData: FormData
): Promise<TratamientoActionState> {
  const parsed = crearTratamientoSchema.safeParse({
    pacienteId: formData.get("pacienteId"),
    titulo: formData.get("titulo"),
    descripcion: formData.get("descripcion") || undefined,
    piezaDental: formData.get("piezaDental") || undefined,
    costoEstimado: formData.get("costoEstimado") || undefined,
    sesionesPlaneadas: formData.get("sesionesPlaneadas") || undefined,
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

  const costo = parsed.data.costoEstimado ? Number(parsed.data.costoEstimado) : null;
  const sesiones = parsed.data.sesionesPlaneadas
    ? Number(parsed.data.sesionesPlaneadas)
    : null;

  const { error } = await supabase.from("tratamientos").insert({
    clinica_id,
    paciente_id: parsed.data.pacienteId,
    titulo: parsed.data.titulo,
    descripcion: parsed.data.descripcion || null,
    pieza_dental: parsed.data.piezaDental || null,
    costo_estimado: costo && !Number.isNaN(costo) ? costo : null,
    sesiones_planeadas: sesiones && !Number.isNaN(sesiones) ? sesiones : null,
    odontologo_id: userId,
  });

  if (error) return { error: "No se pudo crear el tratamiento. Intenta de nuevo." };

  revalidatePath(`/pacientes/${parsed.data.pacienteId}`);
  redirect(`/pacientes/${parsed.data.pacienteId}?tab=tratamientos`);
}

export async function cambiarEstadoTratamiento(
  tratamientoId: string,
  pacienteId: string,
  nuevoEstado: string
) {
  const parsedEstado = estadoTratamiento.safeParse(nuevoEstado);
  if (!parsedEstado.success) return { error: "Estado inválido." };

  const { clinica_id, supabase } = await getMiembroActual();

  const { error } = await supabase
    .from("tratamientos")
    .update({ estado: parsedEstado.data })
    .eq("id", tratamientoId)
    .eq("clinica_id", clinica_id);

  if (error) return { error: "No se pudo actualizar el estado." };

  revalidatePath(`/pacientes/${pacienteId}`);
  return {};
}
