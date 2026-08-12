import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { rolLabels } from "@/lib/validations/equipo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InvitarForm } from "./invitar-form";
import { ToggleActivo } from "./toggle-activo";

export default async function EquipoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: miembroActual } = await supabase
    .from("miembros")
    .select("clinica_id, rol")
    .eq("user_id", user.id)
    .eq("activo", true)
    .maybeSingle();

  if (!miembroActual) redirect("/onboarding");

  const esAdmin = miembroActual.rol === "admin";

  const { data: miembros } = await supabase
    .from("miembros")
    .select("id, nombre, email, rol, activo")
    .eq("clinica_id", miembroActual.clinica_id)
    .order("creado_en", { ascending: true });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Equipo</h1>
        <p className="text-muted-foreground text-sm">
          Gestiona quién tiene acceso a esta clínica.
        </p>
      </div>

      {esAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Invitar miembro</CardTitle>
          </CardHeader>
          <CardContent>
            <InvitarForm />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="text-muted-foreground border-b text-left">
              <tr>
                <th className="px-6 py-3 font-medium">Nombre</th>
                <th className="px-6 py-3 font-medium">Correo</th>
                <th className="px-6 py-3 font-medium">Rol</th>
                <th className="px-6 py-3 font-medium">Estado</th>
                {esAdmin && <th className="px-6 py-3" />}
              </tr>
            </thead>
            <tbody>
              {miembros?.map((m) => (
                <tr key={m.id} className="border-b last:border-0">
                  <td className="px-6 py-3">{m.nombre}</td>
                  <td className="px-6 py-3">{m.email}</td>
                  <td className="px-6 py-3">
                    {rolLabels[m.rol as keyof typeof rolLabels] ?? m.rol}
                  </td>
                  <td className="px-6 py-3">
                    {m.activo ? "Activo" : "Inactivo"}
                  </td>
                  {esAdmin && (
                    <td className="px-6 py-3 text-right">
                      <ToggleActivo miembroId={m.id} activo={m.activo} />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
