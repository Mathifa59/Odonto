"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { createClient } from "@/lib/supabase/client";

/**
 * Sin UI propia: se suscribe a cambios en `citas` de la clinica y refresca
 * la ruta actual (server components) cuando algo cambia, para que la
 * agenda se actualice sin recargar la pagina completa.
 *
 * Ojo: `postgres_changes` respeta RLS, y para eso el socket de Realtime
 * necesita el JWT de la sesion (no solo la anon key). El cliente del
 * navegador no lo manda automaticamente: hay que pasarlo con
 * `realtime.setAuth()` antes de suscribirse, si no la conexion queda
 * autenticada como anonimo y nunca llegan los eventos (RLS los filtra).
 */
export function AgendaRealtime({ clinicaId }: { clinicaId: string }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let canal: ReturnType<typeof supabase.channel> | null = null;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.access_token) {
        supabase.realtime.setAuth(session.access_token);
      }

      canal = supabase
        .channel(`citas-${clinicaId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "citas",
            filter: `clinica_id=eq.${clinicaId}`,
          },
          () => router.refresh()
        )
        .subscribe();
    });

    return () => {
      if (canal) supabase.removeChannel(canal);
    };
  }, [clinicaId, router]);

  return null;
}
