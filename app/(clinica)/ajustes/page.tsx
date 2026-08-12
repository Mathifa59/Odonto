import Link from "next/link";
import { Settings, Users } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const secciones = [
  {
    href: "/ajustes/equipo",
    icon: Users,
    titulo: "Equipo",
    descripcion: "Invita miembros y gestiona sus roles y acceso.",
  },
];

export default function AjustesPage() {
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
      </div>
      <p className="text-muted-foreground flex items-center gap-2 text-sm">
        <Settings className="size-4" />
        Logo, membrete y horarios llegan en F8.2.
      </p>
    </div>
  );
}
