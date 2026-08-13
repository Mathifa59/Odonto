"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { createAdminClient } from "@/lib/supabase/admin";

export interface InvitarPortalState {
  error?: string;
  success?: string;
}

async function origin() {
  const h = await headers();
  return process.env.NEXT_PUBLIC_SITE_URL ?? `http://${h.get("host")}`;
}

export async function invitarPacienteAlPortal(
  pacienteId: string
): Promise<InvitarPortalState> {
  const { clinica_id, supabase } = await getMiembroActual();

  const { data: paciente } = await supabase
    .from("pacientes")
    .select("id, nombres, apellidos, email, user_id")
    .eq("id", pacienteId)
    .eq("clinica_id", clinica_id)
    .maybeSingle();

  if (!paciente) return { error: "Paciente no encontrado." };
  if (paciente.user_id) return { error: "Este paciente ya tiene acceso al portal." };
  if (!paciente.email) {
    return { error: "Agrega un correo al paciente antes de invitarlo." };
  }

  const adminClient = createAdminClient();
  const { data: invitado, error: inviteError } =
    await adminClient.auth.admin.inviteUserByEmail(paciente.email, {
      data: { nombre: `${paciente.nombres} ${paciente.apellidos}` },
      redirectTo: `${await origin()}/auth/confirm?next=/portal`,
    });

  if (inviteError || !invitado.user) {
    return {
      error: "No se pudo enviar la invitación. ¿El correo ya está en uso por otra cuenta?",
    };
  }

  const { error: updateError } = await adminClient
    .from("pacientes")
    .update({ user_id: invitado.user.id })
    .eq("id", pacienteId);

  if (updateError) {
    return { error: "Se envió la invitación pero no se pudo vincular la cuenta." };
  }

  revalidatePath(`/pacientes/${pacienteId}`);
  return { success: `Invitación enviada a ${paciente.email}.` };
}
