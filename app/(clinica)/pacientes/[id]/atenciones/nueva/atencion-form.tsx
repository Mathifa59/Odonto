"use client";

import { useActionState, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";

import { crearAtencion, type CrearAtencionState } from "./actions";
import {
  atencionFormSchema,
  type AtencionFormInput,
} from "@/lib/validations/atencion";
import { comprimirSiEsImagen } from "@/lib/imagenes/comprimir";
import { Button } from "@/components/ui/button";
import { FileDropzone } from "@/components/ui/file-dropzone";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: CrearAtencionState = {};

interface TratamientoOpcion {
  id: string;
  titulo: string;
}

export function AtencionForm({
  pacienteId,
  tratamientos,
}: {
  pacienteId: string;
  tratamientos: TratamientoOpcion[];
}) {
  const [state, formAction, pending] = useActionState(crearAtencion, initialState);
  const [, startTransition] = useTransition();
  const [archivos, setArchivos] = useState<File[]>([]);
  const [comprimiendo, setComprimiendo] = useState(false);

  const form = useForm<AtencionFormInput>({
    resolver: zodResolver(atencionFormSchema),
  });

  function quitarArchivo(index: number) {
    setArchivos((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit(async (data) => {
        setComprimiendo(true);
        const comprimidos = await Promise.all(archivos.map(comprimirSiEsImagen));
        setComprimiendo(false);

        const fd = new FormData();
        fd.append("pacienteId", pacienteId);
        fd.append("tratamientoId", data.tratamientoId ?? "");
        fd.append("motivo", data.motivo ?? "");
        fd.append("diagnostico", data.diagnostico ?? "");
        fd.append("procedimiento", data.procedimiento ?? "");
        fd.append("indicaciones", data.indicaciones ?? "");
        fd.append("notasInternas", data.notasInternas ?? "");
        fd.append("visiblePaciente", "true");
        fd.append("tipoArchivos", "foto");
        comprimidos.forEach((archivo) => fd.append("archivos", archivo));

        startTransition(() => formAction(fd));
      })}
    >
      {tratamientos.length > 0 && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="tratamientoId">Tratamiento asociado (opcional)</Label>
          <select
            id="tratamientoId"
            className="border-input h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
            {...form.register("tratamientoId")}
          >
            <option value="">Sin asociar</option>
            {tratamientos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.titulo}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="motivo">Motivo de la consulta</Label>
        <Input id="motivo" {...form.register("motivo")} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="diagnostico">Diagnóstico</Label>
        <Input id="diagnostico" {...form.register("diagnostico")} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="procedimiento">Procedimiento realizado</Label>
        <Input id="procedimiento" {...form.register("procedimiento")} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="indicaciones">Indicaciones para el paciente</Label>
        <Input id="indicaciones" {...form.register("indicaciones")} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="notasInternas">Notas internas (no visibles para el paciente)</Label>
        <Input id="notasInternas" {...form.register("notasInternas")} />
      </div>

      <div className="flex flex-col gap-2">
        <Label>Imágenes (opcional)</Label>
        <FileDropzone
          onFilesAdded={(nuevos) => setArchivos((prev) => [...prev, ...nuevos])}
        />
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
      </div>

      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
      <Button type="submit" disabled={pending || comprimiendo}>
        {comprimiendo ? "Comprimiendo..." : pending ? "Guardando..." : "Registrar atención"}
      </Button>
    </form>
  );
}
