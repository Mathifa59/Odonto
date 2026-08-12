import { z } from "zod";

export const tipoImagen = z.enum(["radiografia", "foto", "documento"]);

export const tipoImagenLabels: Record<z.infer<typeof tipoImagen>, string> = {
  radiografia: "Radiografía",
  foto: "Foto",
  documento: "Documento",
};

export const subirImagenSchema = z.object({
  pacienteId: z.uuid(),
  tipo: tipoImagen,
  visiblePaciente: z.enum(["true", "false"]).transform((v) => v === "true"),
  descripcion: z.string().optional(),
});
export type SubirImagenInput = z.infer<typeof subirImagenSchema>;
