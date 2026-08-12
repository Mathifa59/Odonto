"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { onboardingSchema } from "@/lib/validations/clinica";

export interface OnboardingActionState {
  error?: string;
}

export async function crearClinica(
  _prevState: OnboardingActionState,
  formData: FormData
): Promise<OnboardingActionState> {
  const parsed = onboardingSchema.safeParse({
    nombre: formData.get("nombre"),
    ruc: formData.get("ruc"),
    sedeNombre: formData.get("sedeNombre"),
    sedeDireccion: formData.get("sedeDireccion"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("crear_clinica_onboarding", {
    p_nombre: parsed.data.nombre,
    p_ruc: parsed.data.ruc ?? "",
    p_sede_nombre: parsed.data.sedeNombre,
    p_sede_direccion: parsed.data.sedeDireccion ?? "",
  });
  if (error) return { error: "No se pudo crear la clínica. Intenta de nuevo." };

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
