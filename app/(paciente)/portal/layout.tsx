import { LogOut } from "lucide-react";

import { cerrarSesion } from "@/app/(auth)/actions";
import { getPacienteActual } from "@/lib/clinica/contexto-paciente";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { PortalNav } from "./portal-nav";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const paciente = await getPacienteActual();

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{paciente.clinica_nombre}</p>
          <p className="text-muted-foreground truncate text-xs">
            {paciente.nombres} {paciente.apellidos}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <ThemeToggle />
          <form action={cerrarSesion}>
            <Button type="submit" variant="ghost" size="icon" aria-label="Cerrar sesión">
              <LogOut />
            </Button>
          </form>
        </div>
      </header>

      <PortalNav />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 p-4">
        {children}
      </main>
    </div>
  );
}
