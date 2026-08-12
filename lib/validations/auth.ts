import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Ingresa un correo válido"),
  password: z.string().min(1, "Ingresa tu contraseña"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const magicLinkSchema = z.object({
  email: z.email("Ingresa un correo válido"),
});
export type MagicLinkInput = z.infer<typeof magicLinkSchema>;

export const registroSchema = z.object({
  nombre: z.string().min(2, "Ingresa tu nombre"),
  email: z.email("Ingresa un correo válido"),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres"),
});
export type RegistroInput = z.infer<typeof registroSchema>;

export const recuperarClaveSchema = z.object({
  email: z.email("Ingresa un correo válido"),
});
export type RecuperarClaveInput = z.infer<typeof recuperarClaveSchema>;

export const actualizarClaveSchema = z.object({
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres"),
});
export type ActualizarClaveInput = z.infer<typeof actualizarClaveSchema>;
