"use client";

import { useActionState, useTransition } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";

import { crearReceta, type RecetaActionState } from "./actions";
import { crearRecetaSchema, type CrearRecetaInput } from "@/lib/validations/receta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: RecetaActionState = {};

export interface MedicamentoFrecuente {
  nombre: string;
  presentacion: string | null;
  dosis: string | null;
  frecuencia: string | null;
  duracion: string | null;
}

const itemVacio = {
  medicamento: "",
  presentacion: "",
  dosis: "",
  frecuencia: "",
  duracion: "",
  guardarFrecuente: false,
};

export function RecetaForm({
  atencionId,
  pacienteId,
  frecuentes,
}: {
  atencionId: string;
  pacienteId: string;
  frecuentes: MedicamentoFrecuente[];
}) {
  const [state, formAction, pending] = useActionState(crearReceta, initialState);
  const [, startTransition] = useTransition();

  const form = useForm<CrearRecetaInput>({
    resolver: zodResolver(crearRecetaSchema),
    defaultValues: {
      atencionId,
      pacienteId,
      indicaciones: "",
      items: [itemVacio],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={form.handleSubmit((data) => {
        startTransition(() => formAction(data));
      })}
    >
      {frecuentes.length > 0 && (
        <div className="flex flex-col gap-2">
          <Label>Medicamentos frecuentes</Label>
          <div className="flex flex-wrap gap-2">
            {frecuentes.map((f) => (
              <button
                key={f.nombre}
                type="button"
                onClick={() =>
                  append({
                    medicamento: f.nombre,
                    presentacion: f.presentacion ?? "",
                    dosis: f.dosis ?? "",
                    frecuencia: f.frecuencia ?? "",
                    duracion: f.duracion ?? "",
                    guardarFrecuente: false,
                  })
                }
                className="bg-muted hover:bg-accent rounded-full px-3 py-1 text-xs font-medium"
              >
                + {f.nombre}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4">
        <Label>Medicamentos</Label>
        {fields.map((field, index) => (
          <div key={field.id} className="flex flex-col gap-3 rounded-lg border p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <Label htmlFor={`items.${index}.medicamento`}>Medicamento</Label>
                <Input
                  id={`items.${index}.medicamento`}
                  {...form.register(`items.${index}.medicamento`)}
                />
                {form.formState.errors.items?.[index]?.medicamento && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.items[index]?.medicamento?.message}
                  </p>
                )}
              </div>
              {fields.length > 1 && (
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="text-muted-foreground hover:text-destructive mt-6"
                  aria-label="Quitar medicamento"
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label htmlFor={`items.${index}.presentacion`}>Presentación</Label>
                <Input
                  id={`items.${index}.presentacion`}
                  placeholder="Tabletas 500mg"
                  {...form.register(`items.${index}.presentacion`)}
                />
              </div>
              <div>
                <Label htmlFor={`items.${index}.dosis`}>Dosis</Label>
                <Input
                  id={`items.${index}.dosis`}
                  placeholder="1 tableta"
                  {...form.register(`items.${index}.dosis`)}
                />
              </div>
              <div>
                <Label htmlFor={`items.${index}.frecuencia`}>Frecuencia</Label>
                <Input
                  id={`items.${index}.frecuencia`}
                  placeholder="Cada 8 horas"
                  {...form.register(`items.${index}.frecuencia`)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor={`items.${index}.duracion`}>Duración</Label>
                <Input
                  id={`items.${index}.duracion`}
                  placeholder="Por 5 días"
                  {...form.register(`items.${index}.duracion`)}
                />
              </div>
              <label className="mt-6 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4"
                  {...form.register(`items.${index}.guardarFrecuente`)}
                />
                Guardar como frecuente
              </label>
            </div>
          </div>
        ))}
        {form.formState.errors.items?.root && (
          <p className="text-destructive text-sm">{form.formState.errors.items.root.message}</p>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => append(itemVacio)}
          className="self-start"
        >
          <Plus />
          Agregar medicamento
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="indicaciones">Indicaciones generales</Label>
        <Input id="indicaciones" {...form.register("indicaciones")} />
      </div>

      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Generando receta..." : "Emitir receta"}
      </Button>
    </form>
  );
}
