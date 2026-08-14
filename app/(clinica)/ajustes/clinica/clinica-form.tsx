"use client";

import { useActionState, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, X } from "lucide-react";

import { actualizarClinica, type ClinicaActionState } from "./actions";
import { actualizarClinicaSchema, type ActualizarClinicaInput } from "@/lib/validations/clinica";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: ClinicaActionState = {};

export function ClinicaForm({
  valoresIniciales,
}: {
  valoresIniciales: ActualizarClinicaInput;
}) {
  const [state, formAction, pending] = useActionState(actualizarClinica, initialState);
  const [, startTransition] = useTransition();
  const [servicios, setServicios] = useState(valoresIniciales.servicios);
  const [nuevoServicio, setNuevoServicio] = useState("");

  const form = useForm<ActualizarClinicaInput>({
    resolver: zodResolver(actualizarClinicaSchema),
    defaultValues: valoresIniciales,
  });

  function agregarServicio() {
    const valor = nuevoServicio.trim();
    if (!valor || servicios.includes(valor)) return;
    setServicios((prev) => [...prev, valor]);
    setNuevoServicio("");
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit((data) => {
        const fd = new FormData();
        fd.append("nombre", data.nombre);
        fd.append("ruc", data.ruc ?? "");
        fd.append("direccion", data.direccion ?? "");
        fd.append("telefono", data.telefono ?? "");
        fd.append("horarioAtencion", data.horarioAtencion ?? "");
        servicios.forEach((s) => fd.append("servicios", s));
        startTransition(() => formAction(fd));
      })}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="nombre">Nombre de la clínica</Label>
          <Input id="nombre" {...form.register("nombre")} />
          {form.formState.errors.nombre && (
            <p className="text-destructive text-sm">{form.formState.errors.nombre.message}</p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="ruc">RUC</Label>
          <Input id="ruc" {...form.register("ruc")} />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor="direccion">Dirección</Label>
          <Input id="direccion" {...form.register("direccion")} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="telefono">Teléfono</Label>
          <Input id="telefono" {...form.register("telefono")} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="horarioAtencion">Horario de atención</Label>
          <Input
            id="horarioAtencion"
            placeholder="Lun-Vie 9:00-18:00, Sáb 9:00-13:00"
            {...form.register("horarioAtencion")}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label>Servicios frecuentes</Label>
        <div className="flex gap-2">
          <Input
            value={nuevoServicio}
            onChange={(e) => setNuevoServicio(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                agregarServicio();
              }
            }}
            placeholder="Ej. Limpieza dental"
          />
          <Button type="button" variant="outline" onClick={agregarServicio}>
            <Plus />
          </Button>
        </div>
        {servicios.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {servicios.map((s) => (
              <span
                key={s}
                className="bg-muted flex items-center gap-1 rounded-full px-3 py-1 text-sm"
              >
                {s}
                <button
                  type="button"
                  aria-label={`Quitar ${s}`}
                  onClick={() => setServicios((prev) => prev.filter((v) => v !== s))}
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
      {state.success && <p className="text-sm text-green-600 dark:text-green-500">{state.success}</p>}

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando..." : "Guardar cambios"}
        </Button>
      </div>
    </form>
  );
}
