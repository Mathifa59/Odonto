// Zona horaria fija del negocio: America/Lima = UTC-5 todo el año (Perú no
// usa horario de verano). Por eso alcanza con un offset fijo, sin
// necesidad de una librería de zonas horarias.
export const OFFSET_LIMA = "-05:00";
export const TZ_LIMA = "America/Lima";

/** Interpreta "YYYY-MM-DD" + "HH:mm" como hora local de Lima. */
export function limaAFechaUTC(fecha: string, hora: string): Date {
  return new Date(`${fecha}T${hora}:00${OFFSET_LIMA}`);
}

/** Rango [00:00, 24:00) de un día en Lima, como Date en UTC. */
export function rangoDiaLima(fecha: string): { desde: Date; hasta: Date } {
  const desde = limaAFechaUTC(fecha, "00:00");
  const hasta = new Date(desde.getTime() + 24 * 60 * 60 * 1000);
  return { desde, hasta };
}

export function formatoHoraLima(fechaISO: string): string {
  return new Date(fechaISO).toLocaleTimeString("es-PE", {
    timeZone: TZ_LIMA,
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatoFechaLarga(fechaISO: string): string {
  return new Date(fechaISO).toLocaleDateString("es-PE", {
    timeZone: TZ_LIMA,
    dateStyle: "long",
  });
}

/** "YYYY-MM-DD" de hoy, en Lima. */
export function hoyLima(): string {
  const partes = new Date().toLocaleDateString("en-CA", { timeZone: TZ_LIMA });
  return partes; // en-CA da formato YYYY-MM-DD
}

/** "YYYY-MM-DD" (fecha calendario en Lima) de un timestamp UTC dado. */
export function fechaLimaDe(fechaISO: string): string {
  return new Date(fechaISO).toLocaleDateString("en-CA", { timeZone: TZ_LIMA });
}

/** "HH:mm" (24h, hora de Lima) de un timestamp UTC dado, para <input type="time">. */
export function horaLima24(fechaISO: string): string {
  return new Date(fechaISO).toLocaleTimeString("en-GB", {
    timeZone: TZ_LIMA,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}
