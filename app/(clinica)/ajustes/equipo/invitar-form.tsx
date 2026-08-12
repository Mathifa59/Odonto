"use client";

import { useActionState, useEffect, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { invitarMiembro, type EquipoActionState } from "./actions";
import {
  invitarMiembroSchema,
  rolLabels,
  type InvitarMiembroInput,
} from "@/lib/validations/equipo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const initialState: EquipoActionState = {};

export function InvitarForm() {
  const [state, formAction, pending] = useActionState(
    invitarMiembro,
    initialState
  );
  const [, startTransition] = useTransition();

  const form = useForm<InvitarMiembroInput>({
    resolver: zodResolver(invitarMiembroSchema),
    defaultValues: { rol: "odontologo" },
  });

  useEffect(() => {
    if (state.success) form.reset({ nombre: "", email: "", rol: form.getValues("rol") });
  }, [state.success, form]);

  return (
    <form
      className="flex flex-col gap-4 sm:flex-row sm:items-end"
      onSubmit={form.handleSubmit((data) => {
        const fd = new FormData();
        fd.append("nombre", data.nombre);
        fd.append("email", data.email);
        fd.append("rol", data.rol);
        startTransition(() => formAction(fd));
      })}
    >
      <div className="flex flex-1 flex-col gap-2">
        <Label htmlFor="nombre">Nombre</Label>
        <Input id="nombre" {...form.register("nombre")} />
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <Label htmlFor="email">Correo</Label>
        <Input id="email" type="email" {...form.register("email")} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="rol">Rol</Label>
        <select
          id="rol"
          className={cn(
            "border-input h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none",
            "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
          )}
          {...form.register("rol")}
        >
          {Object.entries(rolLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Invitando..." : "Invitar"}
      </Button>
      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
      {state.success && (
        <p className="text-sm text-green-600 dark:text-green-500">
          {state.success}
        </p>
      )}
    </form>
  );
}
