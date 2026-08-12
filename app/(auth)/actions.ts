"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import {
  actualizarClaveSchema,
  loginSchema,
  magicLinkSchema,
  recuperarClaveSchema,
  registroSchema,
} from "@/lib/validations/auth";

export interface AuthActionState {
  error?: string;
  success?: string;
}

async function origin() {
  const h = await headers();
  return process.env.NEXT_PUBLIC_SITE_URL ?? `http://${h.get("host")}`;
}

export async function login(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Revisa los datos ingresados." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "Correo o contraseña incorrectos." };

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function loginConMagicLink(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = magicLinkSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Ingresa un correo válido." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${await origin()}/auth/confirm?next=/dashboard`,
    },
  });
  if (error) return { error: "No se pudo enviar el enlace. Intenta de nuevo." };

  return { success: "Te enviamos un enlace de acceso a tu correo." };
}

export async function registrarse(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = registroSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { nombre: parsed.data.nombre },
      emailRedirectTo: `${await origin()}/auth/confirm?next=/onboarding`,
    },
  });
  if (error) {
    if (error.code === "user_already_exists") {
      return { error: "Ya existe una cuenta con ese correo." };
    }
    return { error: "No se pudo crear la cuenta. Intenta de nuevo." };
  }

  if (!data.session) {
    return {
      success: "Revisa tu correo para confirmar la cuenta antes de ingresar.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/onboarding");
}

export async function solicitarRecuperarClave(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = recuperarClaveSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Ingresa un correo válido." };

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await origin()}/auth/confirm?next=/actualizar-clave`,
  });

  // Respuesta genérica: no revelar si el correo existe o no.
  return {
    success: "Si el correo existe, te enviamos instrucciones para recuperar tu clave.",
  };
}

export async function actualizarClave(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = actualizarClaveSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) return { error: "No se pudo actualizar la contraseña." };

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function cerrarSesion() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
