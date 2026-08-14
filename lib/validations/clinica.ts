import { z } from "zod";

export const onboardingSchema = z.object({
  nombre: z.string().min(2, "Ingresa el nombre de la clínica"),
  ruc: z.string().optional(),
  sedeNombre: z.string().min(2, "Ingresa el nombre de la sede"),
  sedeDireccion: z.string().optional(),
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;

export const actualizarClinicaSchema = z.object({
  nombre: z.string().min(2, "Ingresa un nombre"),
  ruc: z.string().optional(),
  direccion: z.string().optional(),
  telefono: z.string().optional(),
  horarioAtencion: z.string().optional(),
  servicios: z.array(z.string()),
});
export type ActualizarClinicaInput = z.infer<typeof actualizarClinicaSchema>;
