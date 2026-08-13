"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { limaAFechaUTC } from "@/lib/fecha";
import {
  crearCitaSchema,
  editarCitaSchema,
  estadoCita,
} from "@/lib/validations/cita";

export interface CitaActionState {
  error?: string;
}

function calcularRango(fecha: string, horaInicio: string, duracionMinutos: string) {
  const inicio = limaAFechaUTC(fecha, horaInicio);
  const fin = new Date(inicio.getTime() + Number(duracionMinutos) * 60_000);
  return { inicio: inicio.toISOString(), fin: fin.toISOString() };
}

function mensajeError(error: { code?: string }) {
  if (error.code === "23P01") {
    return "El odontólogo ya tiene una cita en ese horario.";
  }
  return "No se pudo guardar la cita. Intenta de nuevo.";
}

export async function crearCita(
  _prevState: CitaActionState,
  formData: FormData
): Promise<CitaActionState> {
  const parsed = crearCitaSchema.safeParse({
    pacienteId: formData.get("pacienteId"),
    sedeId: formData.get("sedeId"),
    odontologoId: formData.get("odontologoId"),
    fecha: formData.get("fecha"),
    horaInicio: formData.get("horaInicio"),
    duracionMinutos: formData.get("duracionMinutos"),
    motivo: formData.get("motivo") || undefined,
    notas: formData.get("notas") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const { clinica_id, supabase } = await getMiembroActual();
  const { inicio, fin } = calcularRango(
    parsed.data.fecha,
    parsed.data.horaInicio,
    parsed.data.duracionMinutos
  );

  const { error } = await supabase.from("citas").insert({
    clinica_id,
    sede_id: parsed.data.sedeId,
    paciente_id: parsed.data.pacienteId,
    odontologo_id: parsed.data.odontologoId,
    inicio,
    fin,
    motivo: parsed.data.motivo || null,
    notas: parsed.data.notas || null,
  });

  if (error) return { error: mensajeError(error) };

  revalidatePath("/agenda");
  redirect(`/agenda?fecha=${parsed.data.fecha}`);
}

export async function editarCita(
  _prevState: CitaActionState,
  formData: FormData
): Promise<CitaActionState> {
  const parsed = editarCitaSchema.safeParse({
    citaId: formData.get("citaId"),
    pacienteId: formData.get("pacienteId"),
    sedeId: formData.get("sedeId"),
    odontologoId: formData.get("odontologoId"),
    fecha: formData.get("fecha"),
    horaInicio: formData.get("horaInicio"),
    duracionMinutos: formData.get("duracionMinutos"),
    motivo: formData.get("motivo") || undefined,
    notas: formData.get("notas") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const { clinica_id, supabase } = await getMiembroActual();
  const { inicio, fin } = calcularRango(
    parsed.data.fecha,
    parsed.data.horaInicio,
    parsed.data.duracionMinutos
  );

  const { error } = await supabase
    .from("citas")
    .update({
      sede_id: parsed.data.sedeId,
      paciente_id: parsed.data.pacienteId,
      odontologo_id: parsed.data.odontologoId,
      inicio,
      fin,
      motivo: parsed.data.motivo || null,
      notas: parsed.data.notas || null,
    })
    .eq("id", parsed.data.citaId)
    .eq("clinica_id", clinica_id);

  if (error) return { error: mensajeError(error) };

  revalidatePath("/agenda");
  redirect(`/agenda?fecha=${parsed.data.fecha}`);
}

export async function cambiarEstadoCita(citaId: string, nuevoEstado: string) {
  const parsedEstado = estadoCita.safeParse(nuevoEstado);
  if (!parsedEstado.success) return { error: "Estado inválido." };

  const { clinica_id, supabase } = await getMiembroActual();

  const { error } = await supabase
    .from("citas")
    .update({ estado: parsedEstado.data })
    .eq("id", citaId)
    .eq("clinica_id", clinica_id);

  if (error) return { error: mensajeError(error) };

  revalidatePath("/agenda");
  return {};
}

export async function convertirCitaEnAtencion(citaId: string) {
  const { clinica_id, userId, supabase } = await getMiembroActual();

  const { data: cita } = await supabase
    .from("citas")
    .select("id, paciente_id, motivo, estado")
    .eq("id", citaId)
    .eq("clinica_id", clinica_id)
    .maybeSingle();
  if (!cita) return { error: "Cita no encontrada." };

  const { data: atencion, error: insertError } = await supabase
    .from("atenciones")
    .insert({
      clinica_id,
      paciente_id: cita.paciente_id,
      cita_id: cita.id,
      odontologo_id: userId,
      motivo: cita.motivo,
    })
    .select("id")
    .single();
  if (insertError || !atencion) {
    return { error: "No se pudo crear la atención." };
  }

  await supabase.from("citas").update({ estado: "atendida" }).eq("id", citaId);

  revalidatePath("/agenda");
  revalidatePath(`/pacientes/${cita.paciente_id}`);
  redirect(`/pacientes/${cita.paciente_id}?tab=atenciones`);
}
