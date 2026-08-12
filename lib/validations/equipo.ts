import { z } from "zod";

export const rolMiembro = z.enum(["admin", "odontologo", "recepcion"]);

export const invitarMiembroSchema = z.object({
  nombre: z.string().min(2, "Ingresa el nombre"),
  email: z.email("Ingresa un correo válido"),
  rol: rolMiembro,
});
export type InvitarMiembroInput = z.infer<typeof invitarMiembroSchema>;

export const rolLabels: Record<z.infer<typeof rolMiembro>, string> = {
  admin: "Administrador",
  odontologo: "Odontólogo",
  recepcion: "Recepción",
};
