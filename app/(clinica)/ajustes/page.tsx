import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, Download, Users } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const secciones = [
  {
    href: "/ajustes/clinica",
    icon: Building2,
    titulo: "Datos de la clínica",
    descripcion: "Logo, membrete, horarios y servicios frecuentes.",
  },
  {
    href: "/ajustes/equipo",
    icon: Users,
    titulo: "Equipo",
    descripcion: "Invita miembros y gestiona sus roles y acceso.",
  },
];

export default async function AjustesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: miembro } = await supabase
    .from("miembros")
    .select("rol")
    .eq("user_id", user.id)
    .eq("activo", true)
    .maybeSingle();

  const esAdmin = miembro?.rol === "admin";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Ajustes</h1>
        <p className="text-muted-foreground text-sm">
          Configuración de la clínica.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {secciones.map(({ href, icon: Icon, titulo, descripcion }) => (
          <Link key={href} href={href}>
            <Card className="hover:bg-accent/50 transition-colors">
              <CardHeader>
                <Icon className="text-muted-foreground mb-2 size-5" />
                <CardTitle className="text-base">{titulo}</CardTitle>
                <CardDescription>{descripcion}</CardDescription>
              </CardHeader>
              <CardContent />
            </Card>
          </Link>
        ))}
        {esAdmin && (
          <a href="/ajustes/exportar">
            <Card className="hover:bg-accent/50 transition-colors">
              <CardHeader>
                <Download className="text-muted-foreground mb-2 size-5" />
                <CardTitle className="text-base">Exportar datos</CardTitle>
                <CardDescription>
                  Descarga todos los datos de la clínica (CSV + archivos) en un .zip. Tus datos son tuyos.
                </CardDescription>
              </CardHeader>
              <CardContent />
            </Card>
          </a>
        )}
      </div>
    </div>
  );
}
