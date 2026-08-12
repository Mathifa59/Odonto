"use client";

import { useState, useTransition } from "react";

import { alternarActivoMiembro } from "./actions";
import { Button } from "@/components/ui/button";

export function ToggleActivo({
  miembroId,
  activo,
}: {
  miembroId: string;
  activo: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        size="sm"
        variant={activo ? "outline" : "secondary"}
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await alternarActivoMiembro(miembroId, !activo);
            if (result.error) setError(result.error);
          })
        }
      >
        {activo ? "Desactivar" : "Activar"}
      </Button>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}
