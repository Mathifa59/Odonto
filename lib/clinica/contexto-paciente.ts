import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

/**
 * Resuelve el registro de `pacientes` vinculado al usuario autenticado
 * actual, via la vista `pacientes_portal` (nunca la tabla base: esa
 * vista es la que garantiza que no se exponen columnas internas).
 *
 * Si el mismo correo quedara vinculado como paciente en mas de una
 * clinica, se toma el primero (por fecha de creacion) — no se soporta
 * un selector multi-clinica para el paciente en este MVP.
 */
export async function getPacienteActual() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: paciente } = await supabase
    .from("pacientes_portal")
    .select("*")
    .order("creado_en", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!paciente) redirect("/login");

  return { ...paciente, userId: user.id, supabase };
}
