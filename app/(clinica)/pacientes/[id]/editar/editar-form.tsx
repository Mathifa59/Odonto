"use client";

import { useActionState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";

import { editarPaciente, eliminarPaciente, type PacienteActionState } from "../../actions";
import {
  docTipoLabels,
  editarPacienteSchema,
  sexoPaciente,
  type EditarPacienteInput,
} from "@/lib/validations/paciente";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const initialState: PacienteActionState = {};

const sexoLabels: Record<string, string> = { m: "Masculino", f: "Femenino", otro: "Otro" };

export function EditarPacienteForm({
  pacienteId,
  valoresIniciales,
}: {
  pacienteId: string;
  valoresIniciales: EditarPacienteInput;
}) {
  const editarConId = editarPaciente.bind(null, pacienteId);
  const [state, formAction, pending] = useActionState(editarConId, initialState);
  const [, startTransition] = useTransition();

  const form = useForm<EditarPacienteInput>({
    resolver: zodResolver(editarPacienteSchema),
    defaultValues: valoresIniciales,
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit((data) => {
        const fd = new FormData();
        Object.entries(data).forEach(([key, value]) => fd.append(key, value ?? ""));
        startTransition(() => formAction(fd));
      })}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="docTipo">Tipo de documento</Label>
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
        <div className="flex flex-col gap-2">
          <Label htmlFor="docNumero">Número de documento</Label>
          <Input id="docNumero" {...form.register("docNumero")} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="nombres">Nombres</Label>
          <Input id="nombres" {...form.register("nombres")} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="apellidos">Apellidos</Label>
          <Input id="apellidos" {...form.register("apellidos")} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="fechaNacimiento">Fecha de nacimiento</Label>
          <Input id="fechaNacimiento" type="date" {...form.register("fechaNacimiento")} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="sexo">Sexo</Label>
          <select
            id="sexo"
            className={cn(
              "border-input h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none",
              "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
            )}
            {...form.register("sexo")}
          >
            <option value="">—</option>
            {sexoPaciente.options.map((value) => (
              <option key={value} value={value}>
                {sexoLabels[value]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="telefono">Teléfono</Label>
          <Input id="telefono" {...form.register("telefono")} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Correo</Label>
          <Input id="email" type="email" {...form.register("email")} />
          {form.formState.errors.email && (
            <p className="text-destructive text-sm">
              {form.formState.errors.email.message}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor="direccion">Dirección</Label>
          <Input id="direccion" {...form.register("direccion")} />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor="alergias">Alergias</Label>
          <Input id="alergias" {...form.register("alergias")} />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor="antecedentes">Antecedentes</Label>
          <Input id="antecedentes" {...form.register("antecedentes")} />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor="notasInternas">Notas internas (no visibles para el paciente)</Label>
          <Input id="notasInternas" {...form.register("notasInternas")} />
        </div>
      </div>

      {state.error && <p className="text-destructive text-sm">{state.error}</p>}

      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          className="text-destructive hover:text-destructive"
          onClick={() => {
            if (confirm("¿Eliminar este paciente? Podrás recuperarlo contactando soporte."))
              startTransition(async () => {
                await eliminarPaciente(pacienteId);
              });
          }}
        >
          <Trash2 />
          Eliminar paciente
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando..." : "Guardar cambios"}
        </Button>
      </div>
    </form>
  );
}
