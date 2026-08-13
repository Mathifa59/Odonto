import { z } from "zod";

export const estadoCita = z.enum([
  "agendada",
  "confirmada",
  "atendida",
  "no_asistio",
  "cancelada",
]);

export const estadoCitaLabels: Record<z.infer<typeof estadoCita>, string> = {
  agendada: "Agendada",
  confirmada: "Confirmada",
  atendida: "Atendida",
  no_asistio: "No asistió",
  cancelada: "Cancelada",
};

export const crearCitaSchema = z.object({
  pacienteId: z.uuid("Selecciona un paciente"),
  sedeId: z.uuid("Selecciona una sede"),
  odontologoId: z.uuid("Selecciona un odontólogo"),
  fecha: z.string().min(1, "Selecciona una fecha"),
  horaInicio: z.string().min(1, "Selecciona una hora de inicio"),
  duracionMinutos: z.string().min(1, "Selecciona una duración"),
  motivo: z.string().optional(),
  notas: z.string().optional(),
});
export type CrearCitaInput = z.infer<typeof crearCitaSchema>;

export const editarCitaSchema = crearCitaSchema.extend({
  citaId: z.uuid(),
});
export type EditarCitaInput = z.infer<typeof editarCitaSchema>;
