"use client";

import { useActionState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { crearPaciente, type PacienteActionState } from "../actions";
import {
  altaPacienteSchema,
  docTipoLabels,
  type AltaPacienteInput,
} from "@/lib/validations/paciente";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const initialState: PacienteActionState = {};

export default function NuevoPacientePage() {
  const [state, formAction, pending] = useActionState(crearPaciente, initialState);
  const [, startTransition] = useTransition();

  const form = useForm<AltaPacienteInput>({
    resolver: zodResolver(altaPacienteSchema),
    defaultValues: { docTipo: "dni" },
  });

  return (
    <div className="flex flex-1 items-start justify-center pt-8">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Nuevo paciente</CardTitle>
          <CardDescription>
            Solo lo esencial. Puedes completar el resto de la ficha después.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-4"
            onSubmit={form.handleSubmit((data) => {
              const fd = new FormData();
              fd.append("docTipo", data.docTipo);
              fd.append("docNumero", data.docNumero);
              fd.append("nombres", data.nombres);
              fd.append("apellidos", data.apellidos);
              fd.append("telefono", data.telefono ?? "");
              startTransition(() => formAction(fd));
            })}
          >
            <div className="flex gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="docTipo">Tipo doc.</Label>
                <select
                  id="docTipo"
                  className={cn(
                    "border-input h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none",
                    "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                  )}
                  {...form.register("docTipo")}
                >
                  {Object.entries(docTipoLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-1 flex-col gap-2">
                <Label htmlFor="docNumero">Número de documento</Label>
                <Input id="docNumero" autoFocus {...form.register("docNumero")} />
                {form.formState.errors.docNumero && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.docNumero.message}
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="nombres">Nombres</Label>
              <Input id="nombres" {...form.register("nombres")} />
              {form.formState.errors.nombres && (
                <p className="text-destructive text-sm">
                  {form.formState.errors.nombres.message}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="apellidos">Apellidos</Label>
              <Input id="apellidos" {...form.register("apellidos")} />
              {form.formState.errors.apellidos && (
                <p className="text-destructive text-sm">
                  {form.formState.errors.apellidos.message}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="telefono">Teléfono (opcional)</Label>
              <Input id="telefono" {...form.register("telefono")} />
            </div>
            {state.error && (
              <p className="text-destructive text-sm">{state.error}</p>
            )}
            <Button type="submit" disabled={pending}>
              {pending ? "Guardando..." : "Registrar paciente"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
