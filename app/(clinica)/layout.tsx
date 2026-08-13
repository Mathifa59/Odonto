import { redirect } from "next/navigation";

import { PlanBanner } from "@/components/layout/plan-banner";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import type { InfoPlanClinica } from "@/lib/clinica/plan";
import { createClient } from "@/lib/supabase/server";

export default async function ClinicaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: miembro } = await supabase
    .from("miembros")
    .select("nombre, clinicas(nombre, estado, plan, trial_termina)")
    .eq("user_id", user.id)
    .eq("activo", true)
    .limit(1)
    .maybeSingle();

  if (!miembro) {
    // No es miembro de ninguna clinica. Antes de mandarlo a crear una
    // (onboarding), ver si en realidad es un paciente con acceso al
    // portal — si no, recien ahi es candidato a crear su propia clinica.
    const { data: paciente } = await supabase
      .from("pacientes_portal")
      .select("id")
      .limit(1)
      .maybeSingle();
    redirect(paciente ? "/portal" : "/onboarding");
  }

  const clinica = miembro.clinicas as unknown as InfoPlanClinica & {
    nombre: string;
  };

  return (
    <div className="flex min-h-full flex-1">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar clinicaNombre={clinica?.nombre} usuarioNombre={miembro.nombre} />
        {clinica && <PlanBanner clinica={clinica} />}
        <main className="flex flex-1 flex-col p-6">{children}</main>
      </div>
    </div>
  );
}
