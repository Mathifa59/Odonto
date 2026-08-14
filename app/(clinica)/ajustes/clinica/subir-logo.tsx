"use client";

import { useRef, useState, useTransition } from "react";
import { Upload } from "lucide-react";

import { subirLogo } from "./actions";
import { Button } from "@/components/ui/button";

export function SubirLogo({ logoUrl }: { logoUrl: string | null }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [mensaje, setMensaje] = useState<{ texto: string; error?: boolean } | null>(null);

  function subir(archivo: File) {
    setMensaje(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.append("logo", archivo);
      const res = await subirLogo(fd);
      if (res.error) setMensaje({ texto: res.error, error: true });
      else if (res.success) setMensaje({ texto: res.success });
    });
  }

  return (
    <div className="flex items-center gap-4">
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="Logo de la clínica" className="size-16 rounded-md border object-contain" />
      ) : (
        <div className="bg-muted text-muted-foreground flex size-16 items-center justify-center rounded-md border text-xs">
          Sin logo
        </div>
      )}
      <div className="flex flex-col gap-1">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const archivo = e.target.files?.[0] ?? null;
            if (archivo) subir(archivo);
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() => inputRef.current?.click()}
        >
          <Upload />
          {pending ? "Subiendo..." : "Cambiar logo"}
        </Button>
        {mensaje && (
          <p className={`text-xs ${mensaje.error ? "text-destructive" : "text-green-600 dark:text-green-500"}`}>
            {mensaje.texto}
          </p>
        )}
      </div>
    </div>
  );
}
