import { z } from "zod";

export const estadoTratamiento = z.enum([
  "propuesto",
  "en_curso",
  "finalizado",
  "cancelado",
]);

export const estadoTratamientoLabels: Record<
  z.infer<typeof estadoTratamiento>,
  string
> = {
  propuesto: "Propuesto",
  en_curso: "En curso",
  finalizado: "Finalizado",
  cancelado: "Cancelado",
};

export const crearTratamientoSchema = z.object({
  pacienteId: z.uuid(),
  titulo: z.string().min(2, "Ingresa un título"),
  descripcion: z.string().optional(),
  piezaDental: z.string().optional(),
  costoEstimado: z.string().optional(),
  sesionesPlaneadas: z.string().optional(),
});
export type CrearTratamientoInput = z.infer<typeof crearTratamientoSchema>;
