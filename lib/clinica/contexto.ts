import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export async function getMiembroActual() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: miembro } = await supabase
    .from("miembros")
    .select("id, clinica_id, rol, nombre")
    .eq("user_id", user.id)
    .eq("activo", true)
    .maybeSingle();

  if (!miembro) redirect("/onboarding");

  return { ...miembro, userId: user.id, supabase };
}
