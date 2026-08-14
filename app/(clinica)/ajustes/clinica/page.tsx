import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ClinicaForm } from "./clinica-form";
import { SubirLogo } from "./subir-logo";

const BUCKET = "clinica-media";
const URL_EXPIRACION_SEGUNDOS = 60;

export default async function AjustesClinicaPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: miembro } = await supabase
    .from("miembros")
    .select("clinica_id, rol")
    .eq("user_id", user.id)
    .eq("activo", true)
    .maybeSingle();
  if (!miembro) redirect("/onboarding");

  const { data: clinica } = await supabase
    .from("clinicas")
    .select("nombre, ruc, direccion, telefono, horario_atencion, servicios, logo_path")
    .eq("id", miembro.clinica_id)
    .single();

  if (!clinica) redirect("/dashboard");

  let logoUrl: string | null = null;
  if (clinica.logo_path) {
    const { data: signed } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(clinica.logo_path, URL_EXPIRACION_SEGUNDOS);
    logoUrl = signed?.signedUrl ?? null;
  }

  const esAdmin = miembro.rol === "admin";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Datos de la clínica</h1>
        <p className="text-muted-foreground text-sm">
          Logo, membrete, horarios y servicios frecuentes.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Logo</CardTitle>
        </CardHeader>
        <CardContent>
          {esAdmin ? (
            <SubirLogo logoUrl={logoUrl} />
          ) : logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="Logo de la clínica" className="size-16 rounded-md border object-contain" />
          ) : (
            <p className="text-muted-foreground text-sm">Sin logo.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Membrete y contacto</CardTitle>
        </CardHeader>
        <CardContent>
          {esAdmin ? (
            <ClinicaForm
              valoresIniciales={{
                nombre: clinica.nombre,
                ruc: clinica.ruc ?? "",
                direccion: clinica.direccion ?? "",
                telefono: clinica.telefono ?? "",
                horarioAtencion: clinica.horario_atencion ?? "",
                servicios: clinica.servicios ?? [],
              }}
            />
          ) : (
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground text-xs">Nombre</dt>
                <dd>{clinica.nombre}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">RUC</dt>
                <dd>{clinica.ruc ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">Dirección</dt>
                <dd>{clinica.direccion ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">Teléfono</dt>
                <dd>{clinica.telefono ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">Horario de atención</dt>
                <dd>{clinica.horario_atencion ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">Servicios frecuentes</dt>
                <dd>{clinica.servicios && clinica.servicios.length > 0 ? clinica.servicios.join(", ") : "—"}</dd>
              </div>
            </dl>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
