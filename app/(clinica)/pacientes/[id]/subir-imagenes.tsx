"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import imageCompression from "browser-image-compression";
import { Upload, X } from "lucide-react";

import { subirImagenes, type SubirImagenState } from "./imagenes-actions";
import { tipoImagen, tipoImagenLabels } from "@/lib/validations/imagen";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const initialState: SubirImagenState = {};

async function comprimirSiEsImagen(archivo: File): Promise<File> {
  if (!archivo.type.startsWith("image/")) return archivo;
  try {
    const comprimido = await imageCompression(archivo, {
      maxSizeMB: 1.5,
      maxWidthOrHeight: 2000,
      useWebWorker: true,
    });
    // browser-image-compression no siempre preserva el nombre original
    // del archivo; sin esto, el servidor guarda "blob" como nombre.
    return new File([comprimido], archivo.name, {
      type: comprimido.type || archivo.type,
    });
  } catch {
    return archivo;
  }
}

export function SubirImagenes({ pacienteId }: { pacienteId: string }) {
  const [state, formAction, pending] = useActionState(subirImagenes, initialState);
  const [, startTransition] = useTransition();
  const [archivos, setArchivos] = useState<File[]>([]);
  const [arrastrando, setArrastrando] = useState(false);
  const [comprimiendo, setComprimiendo] = useState(false);
  const [tipo, setTipo] = useState<string>("foto");
  const [visiblePaciente, setVisiblePaciente] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function agregarArchivos(lista: FileList | null) {
    if (!lista) return;
    setArchivos((prev) => [...prev, ...Array.from(lista)]);
  }

  function quitarArchivo(index: number) {
    setArchivos((prev) => prev.filter((_, i) => i !== index));
  }

  async function enviar() {
    if (archivos.length === 0) return;
    setComprimiendo(true);
    const comprimidos = await Promise.all(archivos.map(comprimirSiEsImagen));
    setComprimiendo(false);

    const fd = new FormData();
    fd.append("pacienteId", pacienteId);
    fd.append("tipo", tipo);
    fd.append("visiblePaciente", String(visiblePaciente));
    comprimidos.forEach((archivo) => fd.append("archivos", archivo));

    startTransition(() => {
      formAction(fd);
      setArchivos([]);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-center transition-colors",
          arrastrando ? "border-primary bg-accent/50" : "border-muted-foreground/25"
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setArrastrando(true);
        }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={(e) => {
          e.preventDefault();
          setArrastrando(false);
          agregarArchivos(e.dataTransfer.files);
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
          accept="image/*,application/pdf"
          className="hidden"
          onChange={(e) => agregarArchivos(e.target.files)}
        />
      </div>

      {archivos.length > 0 && (
        <ul className="flex flex-col gap-1">
          {archivos.map((archivo, i) => (
            <li
              key={`${archivo.name}-${i}`}
              className="bg-muted flex items-center justify-between rounded-md px-3 py-1.5 text-sm"
            >
              <span className="truncate">{archivo.name}</span>
              <button
                type="button"
                onClick={() => quitarArchivo(i)}
                className="text-muted-foreground hover:text-foreground"
                aria-label={`Quitar ${archivo.name}`}
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="tipo-imagen">Tipo</Label>
          <select
            id="tipo-imagen"
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            className={cn(
              "border-input h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none",
              "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
            )}
          >
            {tipoImagen.options.map((value) => (
              <option key={value} value={value}>
                {tipoImagenLabels[value]}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 pb-2 text-sm">
          <input
            type="checkbox"
            checked={visiblePaciente}
            onChange={(e) => setVisiblePaciente(e.target.checked)}
            className="size-4"
          />
          Visible para el paciente
        </label>

        <Button
          type="button"
          onClick={enviar}
          disabled={archivos.length === 0 || pending || comprimiendo}
        >
          {comprimiendo
            ? "Comprimiendo..."
            : pending
              ? "Subiendo..."
              : `Subir ${archivos.length || ""}`.trim()}
        </Button>
      </div>

      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
      {state.success && (
        <p className="text-sm text-green-600 dark:text-green-500">{state.success}</p>
      )}
    </div>
  );
}
