import { z } from "zod";

// Schema del formulario (cliente): solo los campos que el usuario llena.
export const atencionFormSchema = z.object({
  tratamientoId: z.string().optional(),
  motivo: z.string().optional(),
  diagnostico: z.string().optional(),
  procedimiento: z.string().optional(),
  indicaciones: z.string().optional(),
  notasInternas: z.string().optional(),
});
export type AtencionFormInput = z.infer<typeof atencionFormSchema>;

// Schema completo (servidor): agrega pacienteId y visiblePaciente, que
// vienen del contexto de la ruta y de un valor fijo, no del formulario.
export const crearAtencionSchema = atencionFormSchema.extend({
  pacienteId: z.uuid(),
  visiblePaciente: z.enum(["true", "false"]).transform((v) => v === "true"),
});
export type CrearAtencionInput = z.infer<typeof crearAtencionSchema>;
