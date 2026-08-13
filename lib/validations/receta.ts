import { z } from "zod";

export const recetaItemSchema = z.object({
  medicamento: z.string().min(1, "Ingresa el medicamento"),
  presentacion: z.string().optional(),
  dosis: z.string().optional(),
  frecuencia: z.string().optional(),
  duracion: z.string().optional(),
  guardarFrecuente: z.boolean().optional(),
});
export type RecetaItemInput = z.infer<typeof recetaItemSchema>;

export const crearRecetaSchema = z.object({
  atencionId: z.uuid(),
  pacienteId: z.uuid(),
  indicaciones: z.string().optional(),
  items: z.array(recetaItemSchema).min(1, "Agrega al menos un medicamento"),
});
export type CrearRecetaInput = z.infer<typeof crearRecetaSchema>;
