"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { esSoloLectura } from "@/lib/clinica/plan";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { invitarMiembroSchema } from "@/lib/validations/equipo";

export interface EquipoActionState {
  error?: string;
  success?: string;
}

async function origin() {
  const h = await headers();
  return process.env.NEXT_PUBLIC_SITE_URL ?? `http://${h.get("host")}`;
}

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado." as const };

  const { data: miembro } = await supabase
    .from("miembros")
    .select("clinica_id, rol, clinicas(estado, plan, trial_termina)")
    .eq("user_id", user.id)
    .eq("activo", true)
    .maybeSingle();

  if (!miembro || miembro.rol !== "admin") {
    return { error: "Solo un administrador puede gestionar el equipo." as const };
  }

  return {
    clinicaId: miembro.clinica_id as string,
    userId: user.id,
    clinica: miembro.clinicas as unknown as {
      estado: string;
      plan: string;
      trial_termina: string;
    },
  };
}

export async function invitarMiembro(
  _prevState: EquipoActionState,
  formData: FormData
): Promise<EquipoActionState> {
  const parsed = invitarMiembroSchema.safeParse({
    nombre: formData.get("nombre"),
    email: formData.get("email"),
    rol: formData.get("rol"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const admin = await requireAdmin();
  if ("error" in admin) return { error: admin.error };
  if (esSoloLectura(admin.clinica)) {
    return {
      error: "La clínica está en modo solo lectura. Activa un plan para invitar miembros.",
    };
  }

  const adminClient = createAdminClient();
  const { data: invitado, error: inviteError } =
    await adminClient.auth.admin.inviteUserByEmail(parsed.data.email, {
      data: { nombre: parsed.data.nombre },
      redirectTo: `${await origin()}/auth/confirm?next=/dashboard`,
    });

  if (inviteError || !invitado.user) {
    return { error: "No se pudo enviar la invitación. ¿El correo ya está en uso?" };
  }

  const { error: insertError } = await adminClient.from("miembros").insert({
    clinica_id: admin.clinicaId,
    user_id: invitado.user.id,
    rol: parsed.data.rol,
    nombre: parsed.data.nombre,
    email: parsed.data.email,
    activo: true,
  });

  if (insertError) {
    return {
      error: "Se envió la invitación pero no se pudo agregar a la clínica.",
    };
  }

  revalidatePath("/ajustes/equipo");
  return { success: `Invitación enviada a ${parsed.data.email}.` };
}

export async function alternarActivoMiembro(
  miembroId: string,
  activo: boolean
): Promise<EquipoActionState> {
  const admin = await requireAdmin();
  if ("error" in admin) return { error: admin.error };

  const supabase = await createClient();

  if (!activo) {
    const { data: objetivo } = await supabase
      .from("miembros")
      .select("user_id")
      .eq("id", miembroId)
      .maybeSingle();
    if (objetivo?.user_id === admin.userId) {
      return { error: "No puedes desactivarte a ti mismo." };
    }
  }

  const { error } = await supabase
    .from("miembros")
    .update({ activo })
    .eq("id", miembroId)
    .eq("clinica_id", admin.clinicaId);

  if (error) return { error: "No se pudo actualizar el miembro." };

  revalidatePath("/ajustes/equipo");
  return {};
}
