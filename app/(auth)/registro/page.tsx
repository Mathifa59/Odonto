"use client";

import Link from "next/link";
import { useActionState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { registrarse, type AuthActionState } from "../actions";
import { registroSchema, type RegistroInput } from "@/lib/validations/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: AuthActionState = {};

export default function RegistroPage() {
  const [state, formAction, pending] = useActionState(registrarse, initialState);
  const [, startTransition] = useTransition();

  const form = useForm<RegistroInput>({
    resolver: zodResolver(registroSchema),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Crear cuenta</CardTitle>
        <CardDescription>
          Regístrate para empezar tu prueba gratuita de 14 días.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={form.handleSubmit((data) => {
            const fd = new FormData();
            fd.append("nombre", data.nombre);
            fd.append("email", data.email);
            fd.append("password", data.password);
            startTransition(() => formAction(fd));
          })}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="nombre">Nombre</Label>
            <Input id="nombre" autoComplete="name" {...form.register("nombre")} />
            {form.formState.errors.nombre && (
              <p className="text-destructive text-sm">
                {form.formState.errors.nombre.message}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Correo</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              {...form.register("email")}
            />
            {form.formState.errors.email && (
              <p className="text-destructive text-sm">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Contraseña</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              {...form.register("password")}
            />
            {form.formState.errors.password && (
              <p className="text-destructive text-sm">
                {form.formState.errors.password.message}
              </p>
            )}
          </div>
          {state.error && <p className="text-destructive text-sm">{state.error}</p>}
          {state.success && (
            <p className="text-sm text-green-600 dark:text-green-500">
              {state.success}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {pending ? "Creando cuenta..." : "Crear cuenta"}
          </Button>
        </form>

        <p className="text-muted-foreground mt-4 text-center text-sm">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="text-foreground hover:underline">
            Ingresa
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
