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

  if (!miembro) redirect("/onboarding");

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
