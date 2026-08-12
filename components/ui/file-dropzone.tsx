"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";

import { cn } from "@/lib/utils";

export function FileDropzone({
  onFilesAdded,
  accept = "image/*,application/pdf",
  className,
}: {
  onFilesAdded: (archivos: File[]) => void;
  accept?: string;
  className?: string;
}) {
  const [arrastrando, setArrastrando] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-center transition-colors",
        arrastrando ? "border-primary bg-accent/50" : "border-muted-foreground/25",
        className
      )}
      onDragOver={(e) => {
        e.preventDefault();
        setArrastrando(true);
      }}
      onDragLeave={() => setArrastrando(false)}
      onDrop={(e) => {
        e.preventDefault();
        setArrastrando(false);
        // Convertir a array plano de inmediato: e.dataTransfer.files es un
        // FileList vivo que puede quedar vacio si algo lo lee mas tarde.
        const archivos = Array.from(e.dataTransfer.files);
        if (archivos.length) onFilesAdded(archivos);
      }}
    >
      <Upload className="text-muted-foreground size-8" />
      <p className="text-sm">
        Arrastra archivos aquí o{" "}
        <button
          type="button"
          className="text-primary underline"
          onClick={() => inputRef.current?.click()}
        >
          elige archivos
        </button>
      </p>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={accept}
        className="hidden"
        onChange={(e) => {
          // Igual que arriba: copiar a array plano ANTES de limpiar el
          // input, para no pasar una referencia viva que React (en modo
          // estricto de desarrollo) puede leer de nuevo mas tarde, cuando
          // ya esta vacia.
          const archivos = Array.from(e.target.files ?? []);
          if (archivos.length) onFilesAdded(archivos);
          e.target.value = "";
        }}
      />
    </div>
  );
}
