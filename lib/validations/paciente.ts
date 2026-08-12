import { z } from "zod";

export const docTipo = z.enum(["dni", "ce", "pasaporte", "otro"]);
export const sexoPaciente = z.enum(["m", "f", "otro"]);

export const docTipoLabels: Record<z.infer<typeof docTipo>, string> = {
  dni: "DNI",
  ce: "Carné de extranjería",
  pasaporte: "Pasaporte",
  otro: "Otro",
};

export const altaPacienteSchema = z.object({
  docTipo,
  docNumero: z.string().min(3, "Ingresa el número de documento"),
  nombres: z.string().min(2, "Ingresa los nombres"),
  apellidos: z.string().min(2, "Ingresa los apellidos"),
  telefono: z.string().optional(),
});
export type AltaPacienteInput = z.infer<typeof altaPacienteSchema>;

export const editarPacienteSchema = z.object({
  docTipo,
  docNumero: z.string().min(3, "Ingresa el número de documento"),
  nombres: z.string().min(2, "Ingresa los nombres"),
  apellidos: z.string().min(2, "Ingresa los apellidos"),
  fechaNacimiento: z.string().optional(),
  sexo: z.union([sexoPaciente, z.literal("")]).optional(),
  telefono: z.string().optional(),
  email: z.union([z.email("Correo inválido"), z.literal("")]).optional(),
  direccion: z.string().optional(),
  alergias: z.string().optional(),
  antecedentes: z.string().optional(),
  notasInternas: z.string().optional(),
});
export type EditarPacienteInput = z.infer<typeof editarPacienteSchema>;
