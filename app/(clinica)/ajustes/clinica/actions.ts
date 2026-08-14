"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

import { esSoloLectura } from "@/lib/clinica/plan";
import { createClient } from "@/lib/supabase/server";
import { actualizarClinicaSchema } from "@/lib/validations/clinica";

const BUCKET = "clinica-media";

export interface ClinicaActionState {
  error?: string;
  success?: string;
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
    return { error: "Solo un administrador puede editar los ajustes de la clínica." as const };
  }

  return {
    clinicaId: miembro.clinica_id as string,
    supabase,
    clinica: miembro.clinicas as unknown as {
      estado: string;
      plan: string;
      trial_termina: string;
    },
  };
}

export async function actualizarClinica(
  _prevState: ClinicaActionState,
  formData: FormData
): Promise<ClinicaActionState> {
  const parsed = actualizarClinicaSchema.safeParse({
    nombre: formData.get("nombre"),
    ruc: formData.get("ruc") || undefined,
    direccion: formData.get("direccion") || undefined,
    telefono: formData.get("telefono") || undefined,
    horarioAtencion: formData.get("horarioAtencion") || undefined,
    servicios: formData.getAll("servicios").filter((s) => typeof s === "string" && s.length > 0),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const admin = await requireAdmin();
  if ("error" in admin) return { error: admin.error };
  if (esSoloLectura(admin.clinica)) {
    return { error: "La clínica está en modo solo lectura. Activa un plan para editar los ajustes." };
  }

  const { error } = await admin.supabase
    .from("clinicas")
    .update({
      nombre: parsed.data.nombre,
      ruc: parsed.data.ruc || null,
      direccion: parsed.data.direccion || null,
      telefono: parsed.data.telefono || null,
      horario_atencion: parsed.data.horarioAtencion || null,
      servicios: parsed.data.servicios,
    })
    .eq("id", admin.clinicaId);

  if (error) return { error: "No se pudieron guardar los cambios." };

  revalidatePath("/ajustes/clinica");
  return { success: "Ajustes guardados." };
}

export async function subirLogo(formData: FormData): Promise<ClinicaActionState> {
  const archivo = formData.get("logo");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { error: "Selecciona una imagen." };
  }

  const admin = await requireAdmin();
  if ("error" in admin) return { error: admin.error };
  if (esSoloLectura(admin.clinica)) {
    return { error: "La clínica está en modo solo lectura. Activa un plan para cambiar el logo." };
  }

  const extension = archivo.name.split(".").pop() || "png";
  const path = `${admin.clinicaId}/logo/${randomUUID()}.${extension}`;

  const { error: uploadError } = await admin.supabase.storage
    .from(BUCKET)
    .upload(path, archivo, { contentType: archivo.type });
  if (uploadError) return { error: "No se pudo subir el logo." };

  const { error: updateError } = await admin.supabase
    .from("clinicas")
    .update({ logo_path: path })
    .eq("id", admin.clinicaId);
  if (updateError) {
    await admin.supabase.storage.from(BUCKET).remove([path]);
    return { error: "El logo se subió pero no se pudo guardar." };
  }

  revalidatePath("/ajustes/clinica");
  return { success: "Logo actualizado." };
}
