"use client";

import Link from "next/link";
import { useActionState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { solicitarRecuperarClave, type AuthActionState } from "../actions";
import { recuperarClaveSchema, type RecuperarClaveInput } from "@/lib/validations/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: AuthActionState = {};

export default function RecuperarClavePage() {
  const [state, formAction, pending] = useActionState(
    solicitarRecuperarClave,
    initialState
  );
  const [, startTransition] = useTransition();

  const form = useForm<RecuperarClaveInput>({
    resolver: zodResolver(recuperarClaveSchema),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recuperar contraseña</CardTitle>
        <CardDescription>
          Te enviaremos un enlace para restablecer tu contraseña.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={form.handleSubmit((data) => {
            const fd = new FormData();
            fd.append("email", data.email);
            startTransition(() => formAction(fd));
          })}
        >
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
          {state.error && <p className="text-destructive text-sm">{state.error}</p>}
          {state.success && (
            <p className="text-sm text-green-600 dark:text-green-500">
              {state.success}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {pending ? "Enviando..." : "Enviar instrucciones"}
          </Button>
        </form>

        <p className="text-muted-foreground mt-4 text-center text-sm">
          <Link href="/login" className="text-foreground hover:underline">
            Volver a ingresar
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
