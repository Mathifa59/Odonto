"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { login, loginConMagicLink, type AuthActionState } from "../actions";
import { loginSchema, magicLinkSchema, type LoginInput, type MagicLinkInput } from "@/lib/validations/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: AuthActionState = {};

export default function LoginPage() {
  const [modo, setModo] = useState<"clave" | "magic">("clave");
  const [state, formAction, pending] = useActionState(login, initialState);
  const [magicState, magicFormAction, magicPending] = useActionState(
    loginConMagicLink,
    initialState
  );
  const [, startTransition] = useTransition();

  const passwordForm = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });
  const magicForm = useForm<MagicLinkInput>({
    resolver: zodResolver(magicLinkSchema),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ingresar</CardTitle>
        <CardDescription>Accede a tu cuenta de Odonto.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {modo === "clave" ? (
          <form
            className="flex flex-col gap-4"
            onSubmit={passwordForm.handleSubmit((data) => {
              const fd = new FormData();
              fd.append("email", data.email);
              fd.append("password", data.password);
              startTransition(() => formAction(fd));
            })}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Correo</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                {...passwordForm.register("email")}
              />
              {passwordForm.formState.errors.email && (
                <p className="text-destructive text-sm">
                  {passwordForm.formState.errors.email.message}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Contraseña</Label>
                <Link
                  href="/recuperar-clave"
                  className="text-muted-foreground text-xs hover:underline"
                >
                  ¿Olvidaste tu clave?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                {...passwordForm.register("password")}
              />
              {passwordForm.formState.errors.password && (
                <p className="text-destructive text-sm">
                  {passwordForm.formState.errors.password.message}
                </p>
              )}
            </div>
            {state.error && <p className="text-destructive text-sm">{state.error}</p>}
            <Button type="submit" disabled={pending}>
              {pending ? "Ingresando..." : "Ingresar"}
            </Button>
          </form>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={magicForm.handleSubmit((data) => {
              const fd = new FormData();
              fd.append("email", data.email);
              startTransition(() => magicFormAction(fd));
            })}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="magic-email">Correo</Label>
              <Input
                id="magic-email"
                type="email"
                autoComplete="email"
                {...magicForm.register("email")}
              />
              {magicForm.formState.errors.email && (
                <p className="text-destructive text-sm">
                  {magicForm.formState.errors.email.message}
                </p>
              )}
            </div>
            {magicState.error && (
              <p className="text-destructive text-sm">{magicState.error}</p>
            )}
            {magicState.success && (
              <p className="text-sm text-green-600 dark:text-green-500">
                {magicState.success}
              </p>
            )}
            <Button type="submit" disabled={magicPending}>
              {magicPending ? "Enviando..." : "Enviar enlace de acceso"}
            </Button>
          </form>
        )}

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setModo(modo === "clave" ? "magic" : "clave")}
        >
          {modo === "clave"
            ? "Ingresar con enlace mágico"
            : "Ingresar con contraseña"}
        </Button>

        <p className="text-muted-foreground text-center text-sm">
          ¿No tienes cuenta?{" "}
          <Link href="/registro" className="text-foreground hover:underline">
            Regístrate
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
