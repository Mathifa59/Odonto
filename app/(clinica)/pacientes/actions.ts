"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { altaPacienteSchema, editarPacienteSchema } from "@/lib/validations/paciente";

export interface PacienteActionState {
  error?: string;
}

export async function crearPaciente(
  _prevState: PacienteActionState,
  formData: FormData
): Promise<PacienteActionState> {
  const parsed = altaPacienteSchema.safeParse({
    docTipo: formData.get("docTipo"),
    docNumero: formData.get("docNumero"),
    nombres: formData.get("nombres"),
    apellidos: formData.get("apellidos"),
    telefono: formData.get("telefono") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const { clinica_id, userId, supabase } = await getMiembroActual();

  const { data, error } = await supabase
    .from("pacientes")
    .insert({
      clinica_id,
      doc_tipo: parsed.data.docTipo,
      doc_numero: parsed.data.docNumero,
      nombres: parsed.data.nombres,
      apellidos: parsed.data.apellidos,
      telefono: parsed.data.telefono || null,
      creado_por: userId,
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      return { error: "Ya existe un paciente con ese documento en esta clínica." };
    }
    return { error: "No se pudo registrar el paciente. Intenta de nuevo." };
  }

  revalidatePath("/pacientes");
  redirect(`/pacientes/${data.id}`);
}

export async function editarPaciente(
  pacienteId: string,
  _prevState: PacienteActionState,
  formData: FormData
): Promise<PacienteActionState> {
  const parsed = editarPacienteSchema.safeParse({
    docTipo: formData.get("docTipo"),
    docNumero: formData.get("docNumero"),
    nombres: formData.get("nombres"),
    apellidos: formData.get("apellidos"),
    fechaNacimiento: formData.get("fechaNacimiento") || undefined,
    sexo: formData.get("sexo") || undefined,
    telefono: formData.get("telefono") || undefined,
    email: formData.get("email") || undefined,
    direccion: formData.get("direccion") || undefined,
    alergias: formData.get("alergias") || undefined,
    antecedentes: formData.get("antecedentes") || undefined,
    notasInternas: formData.get("notasInternas") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const { clinica_id, supabase } = await getMiembroActual();

  const { error } = await supabase
    .from("pacientes")
    .update({
      doc_tipo: parsed.data.docTipo,
      doc_numero: parsed.data.docNumero,
      nombres: parsed.data.nombres,
      apellidos: parsed.data.apellidos,
      fecha_nacimiento: parsed.data.fechaNacimiento || null,
      sexo: parsed.data.sexo || null,
      telefono: parsed.data.telefono || null,
      email: parsed.data.email || null,
      direccion: parsed.data.direccion || null,
      alergias: parsed.data.alergias || null,
      antecedentes: parsed.data.antecedentes || null,
      notas_internas: parsed.data.notasInternas || null,
    })
    .eq("id", pacienteId)
    .eq("clinica_id", clinica_id);

  if (error) {
    if (error.code === "23505") {
      return { error: "Ya existe un paciente con ese documento en esta clínica." };
    }
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }

  revalidatePath(`/pacientes/${pacienteId}`);
  redirect(`/pacientes/${pacienteId}`);
}

export async function eliminarPaciente(pacienteId: string) {
  const { clinica_id, supabase } = await getMiembroActual();

  const { error } = await supabase
    .from("pacientes")
    .update({ eliminado_en: new Date().toISOString() })
    .eq("id", pacienteId)
    .eq("clinica_id", clinica_id);

  if (error) return { error: "No se pudo eliminar el paciente." };

  revalidatePath("/pacientes");
  redirect("/pacientes");
}
