"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { crearRecetaSchema, type CrearRecetaInput } from "@/lib/validations/receta";
import { generarRecetaPdf } from "@/lib/recetas/pdf";
import { docTipoLabels } from "@/lib/validations/paciente";
import { formatoFechaLarga } from "@/lib/fecha";

export interface RecetaActionState {
  error?: string;
}

const BUCKET = "clinica-media";

export async function crearReceta(
  _prevState: RecetaActionState,
  input: CrearRecetaInput
): Promise<RecetaActionState> {
  const parsed = crearRecetaSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const { clinica_id, userId, nombre: nombreOdontologo, supabase } = await getMiembroActual();

  const [{ data: clinica }, { data: paciente }, { data: atencion }] = await Promise.all([
    supabase.from("clinicas").select("nombre, ruc").eq("id", clinica_id).maybeSingle(),
    supabase
      .from("pacientes")
      .select("id, nombres, apellidos, doc_tipo, doc_numero")
      .eq("id", parsed.data.pacienteId)
      .eq("clinica_id", clinica_id)
      .maybeSingle(),
    supabase
      .from("atenciones")
      .select("id")
      .eq("id", parsed.data.atencionId)
      .eq("clinica_id", clinica_id)
      .maybeSingle(),
  ]);

  if (!paciente) return { error: "Paciente no encontrado." };
  if (!atencion) return { error: "Atención no encontrada." };

  const { data: receta, error: recetaError } = await supabase
    .from("recetas")
    .insert({
      clinica_id,
      paciente_id: parsed.data.pacienteId,
      atencion_id: parsed.data.atencionId,
      odontologo_id: userId,
      indicaciones: parsed.data.indicaciones || null,
    })
    .select("id, fecha")
    .single();

  if (recetaError || !receta) {
    return { error: "No se pudo crear la receta. Intenta de nuevo." };
  }

  const { error: itemsError } = await supabase.from("receta_items").insert(
    parsed.data.items.map((item) => ({
      clinica_id,
      receta_id: receta.id,
      medicamento: item.medicamento,
      presentacion: item.presentacion || null,
      dosis: item.dosis || null,
      frecuencia: item.frecuencia || null,
      duracion: item.duracion || null,
    }))
  );
  if (itemsError) {
    return { error: "No se pudieron guardar los medicamentos." };
  }

  const frecuentes = parsed.data.items.filter((i) => i.guardarFrecuente);
  if (frecuentes.length > 0) {
    await supabase.from("medicamentos_frecuentes").upsert(
      frecuentes.map((item) => ({
        clinica_id,
        nombre: item.medicamento,
        presentacion: item.presentacion || null,
        dosis: item.dosis || null,
        frecuencia: item.frecuencia || null,
        duracion: item.duracion || null,
      })),
      { onConflict: "clinica_id,nombre", ignoreDuplicates: false }
    );
  }

  const pdfBuffer = await generarRecetaPdf({
    clinicaNombre: clinica?.nombre ?? "Clínica",
    clinicaRuc: clinica?.ruc ?? null,
    odontologoNombre: nombreOdontologo,
    pacienteNombre: `${paciente.nombres} ${paciente.apellidos}`,
    pacienteDocumento: `${docTipoLabels[paciente.doc_tipo as keyof typeof docTipoLabels] ?? paciente.doc_tipo} ${paciente.doc_numero}`,
    fecha: formatoFechaLarga(receta.fecha),
    indicaciones: parsed.data.indicaciones || null,
    items: parsed.data.items.map((i) => ({
      medicamento: i.medicamento,
      presentacion: i.presentacion || null,
      dosis: i.dosis || null,
      frecuencia: i.frecuencia || null,
      duracion: i.duracion || null,
    })),
  });

  const pdfPath = `${clinica_id}/${parsed.data.pacienteId}/recetas/${receta.id}.pdf`;
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(pdfPath, pdfBuffer, { contentType: "application/pdf" });

  if (!uploadError) {
    await supabase.from("recetas").update({ pdf_path: pdfPath }).eq("id", receta.id);
  }

  revalidatePath(`/pacientes/${parsed.data.pacienteId}`);
  redirect(`/pacientes/${parsed.data.pacienteId}?tab=recetas`);
}
