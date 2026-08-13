"use client";

import { useActionState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { crearCita, editarCita, type CitaActionState } from "./actions";
import { crearCitaSchema, type CrearCitaInput } from "@/lib/validations/cita";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const initialState: CitaActionState = {};

const DURACIONES = [
  { minutos: "15", label: "15 min" },
  { minutos: "30", label: "30 min" },
  { minutos: "45", label: "45 min" },
  { minutos: "60", label: "1 hora" },
  { minutos: "90", label: "1 h 30 min" },
];

interface Opcion {
  id: string;
  nombre: string;
}

export function CitaForm({
  citaId,
  valoresIniciales,
  pacientes,
  sedes,
  odontologos,
}: {
  citaId?: string;
  valoresIniciales: Partial<CrearCitaInput> & { fecha: string };
  pacientes: Opcion[];
  sedes: Opcion[];
  odontologos: Opcion[];
}) {
  const accion = citaId ? editarCita : crearCita;
  const [state, formAction, pending] = useActionState(accion, initialState);
  const [, startTransition] = useTransition();

  const form = useForm<CrearCitaInput>({
    resolver: zodResolver(crearCitaSchema),
    defaultValues: {
      horaInicio: "09:00",
      duracionMinutos: "30",
      sedeId: sedes[0]?.id,
      ...valoresIniciales,
    },
  });

  const selectClass = cn(
    "border-input h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none",
    "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
  );

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit((data) => {
        const fd = new FormData();
        if (citaId) fd.append("citaId", citaId);
        Object.entries(data).forEach(([key, value]) => fd.append(key, value ?? ""));
        startTransition(() => formAction(fd));
      })}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="pacienteId">Paciente</Label>
        <select id="pacienteId" className={selectClass} {...form.register("pacienteId")}>
          <option value="">Selecciona un paciente</option>
          {pacientes.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
        {form.formState.errors.pacienteId && (
          <p className="text-destructive text-sm">
            {form.formState.errors.pacienteId.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="odontologoId">Odontólogo</Label>
        <select id="odontologoId" className={selectClass} {...form.register("odontologoId")}>
          <option value="">Selecciona un odontólogo</option>
          {odontologos.map((o) => (
            <option key={o.id} value={o.id}>
              {o.nombre}
            </option>
          ))}
        </select>
        {form.formState.errors.odontologoId && (
          <p className="text-destructive text-sm">
            {form.formState.errors.odontologoId.message}
          </p>
        )}
      </div>

      {sedes.length > 1 && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="sedeId">Sede</Label>
          <select id="sedeId" className={selectClass} {...form.register("sedeId")}>
            {sedes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="fecha">Fecha</Label>
          <Input id="fecha" type="date" {...form.register("fecha")} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="horaInicio">Hora</Label>
          <Input id="horaInicio" type="time" {...form.register("horaInicio")} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="duracionMinutos">Duración</Label>
          <select
            id="duracionMinutos"
            className={selectClass}
            {...form.register("duracionMinutos")}
          >
            {DURACIONES.map((d) => (
              <option key={d.minutos} value={d.minutos}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="motivo">Motivo</Label>
        <Input id="motivo" {...form.register("motivo")} />
      </div>

      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando..." : citaId ? "Guardar cambios" : "Agendar cita"}
      </Button>
    </form>
  );
}
