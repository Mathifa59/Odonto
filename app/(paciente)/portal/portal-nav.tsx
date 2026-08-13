"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const TABS = [
  { href: "/portal", label: "Inicio" },
  { href: "/portal/tratamiento", label: "Tratamiento" },
  { href: "/portal/citas", label: "Citas" },
  { href: "/portal/atenciones", label: "Atenciones" },
  { href: "/portal/imagenes", label: "Imágenes" },
  { href: "/portal/recetas", label: "Recetas" },
] as const;

export function PortalNav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto border-b px-2">
      {TABS.map((tab) => {
        const activa = tab.href === "/portal" ? pathname === "/portal" : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
              activa
                ? "border-primary text-foreground"
                : "text-muted-foreground hover:text-foreground border-transparent"
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
