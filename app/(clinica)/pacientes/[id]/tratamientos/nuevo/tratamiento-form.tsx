"use client";

import { useActionState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { crearTratamiento } from "../actions";
import type { TratamientoActionState } from "../actions";
import {
  crearTratamientoSchema,
  type CrearTratamientoInput,
} from "@/lib/validations/tratamiento";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: TratamientoActionState = {};

export function TratamientoForm({ pacienteId }: { pacienteId: string }) {
  const [state, formAction, pending] = useActionState(crearTratamiento, initialState);
  const [, startTransition] = useTransition();

  const form = useForm<CrearTratamientoInput>({
    resolver: zodResolver(crearTratamientoSchema),
    defaultValues: { pacienteId },
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit((data) => {
        const fd = new FormData();
        fd.append("pacienteId", pacienteId);
        fd.append("titulo", data.titulo);
        fd.append("descripcion", data.descripcion ?? "");
        fd.append("piezaDental", data.piezaDental ?? "");
        fd.append("costoEstimado", data.costoEstimado ?? "");
        fd.append("sesionesPlaneadas", data.sesionesPlaneadas ?? "");
        startTransition(() => formAction(fd));
      })}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="titulo">Título</Label>
        <Input id="titulo" placeholder="Ej. Endodoncia pieza 16" {...form.register("titulo")} />
        {form.formState.errors.titulo && (
          <p className="text-destructive text-sm">
            {form.formState.errors.titulo.message}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="descripcion">Descripción</Label>
        <Input id="descripcion" {...form.register("descripcion")} />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="piezaDental">Pieza dental</Label>
          <Input id="piezaDental" placeholder="16" {...form.register("piezaDental")} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="costoEstimado">Costo estimado</Label>
          <Input
            id="costoEstimado"
            type="number"
            step="0.01"
            {...form.register("costoEstimado")}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="sesionesPlaneadas">Sesiones planeadas</Label>
          <Input
            id="sesionesPlaneadas"
            type="number"
            min="1"
            {...form.register("sesionesPlaneadas")}
          />
        </div>
      </div>
      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Creando..." : "Crear tratamiento"}
      </Button>
    </form>
  );
}
