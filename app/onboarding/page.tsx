"use client";

import { useActionState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { crearClinica, type OnboardingActionState } from "./actions";
import { onboardingSchema, type OnboardingInput } from "@/lib/validations/clinica";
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

const initialState: OnboardingActionState = {};

export default function OnboardingPage() {
  const [state, formAction, pending] = useActionState(crearClinica, initialState);
  const [, startTransition] = useTransition();

  const form = useForm<OnboardingInput>({
    resolver: zodResolver(onboardingSchema),
  });

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Crea tu clínica</CardTitle>
          <CardDescription>
            Empieza tu prueba gratuita de 14 días. Puedes cargar el resto de
            datos después.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-4"
            onSubmit={form.handleSubmit((data) => {
              const fd = new FormData();
              fd.append("nombre", data.nombre);
              fd.append("ruc", data.ruc ?? "");
              fd.append("sedeNombre", data.sedeNombre);
              fd.append("sedeDireccion", data.sedeDireccion ?? "");
              startTransition(() => formAction(fd));
            })}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="nombre">Nombre de la clínica</Label>
              <Input id="nombre" {...form.register("nombre")} />
              {form.formState.errors.nombre && (
                <p className="text-destructive text-sm">
                  {form.formState.errors.nombre.message}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="ruc">RUC (opcional)</Label>
              <Input id="ruc" {...form.register("ruc")} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="sedeNombre">Nombre de la sede principal</Label>
              <Input id="sedeNombre" {...form.register("sedeNombre")} />
              {form.formState.errors.sedeNombre && (
                <p className="text-destructive text-sm">
                  {form.formState.errors.sedeNombre.message}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="sedeDireccion">Dirección (opcional)</Label>
              <Input id="sedeDireccion" {...form.register("sedeDireccion")} />
            </div>
            {state.error && (
              <p className="text-destructive text-sm">{state.error}</p>
            )}
            <Button type="submit" disabled={pending}>
              {pending ? "Creando..." : "Crear clínica"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
