"use client";

import { useState, useTransition } from "react";
import { UserCheck } from "lucide-react";

import { invitarPacienteAlPortal } from "./portal-actions";
import { Button } from "@/components/ui/button";

export function VincularPortal({
  pacienteId,
  tieneAcceso,
  tieneCorreo,
}: {
  pacienteId: string;
  tieneAcceso: boolean;
  tieneCorreo: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [mensaje, setMensaje] = useState<{ texto: string; error?: boolean } | null>(null);

  if (tieneAcceso) {
    return (
      <p className="text-muted-foreground flex items-center gap-2 text-sm">
        <UserCheck className="text-green-600 dark:text-green-500 size-4" />
        Este paciente tiene acceso al portal.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending || !tieneCorreo}
        onClick={() =>
          startTransition(async () => {
            setMensaje(null);
            const res = await invitarPacienteAlPortal(pacienteId);
            if (res.error) setMensaje({ texto: res.error, error: true });
            else if (res.success) setMensaje({ texto: res.success });
          })
        }
      >
        <UserCheck />
        {pending ? "Invitando..." : "Invitar al portal"}
      </Button>
      {!tieneCorreo && (
        <p className="text-muted-foreground text-xs">
          Agrega un correo al paciente para poder invitarlo.
        </p>
      )}
      {mensaje && (
        <p className={`text-xs ${mensaje.error ? "text-destructive" : "text-green-600 dark:text-green-500"}`}>
          {mensaje.texto}
        </p>
      )}
    </div>
  );
}
