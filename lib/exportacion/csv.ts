function escaparCampo(valor: unknown): string {
  if (valor === null || valor === undefined) return "";
  const texto = Array.isArray(valor) ? valor.join("; ") : String(valor);
  if (/[",\n]/.test(texto)) return `"${texto.replace(/"/g, '""')}"`;
  return texto;
}

export function filasACsv(columnas: string[], filas: Record<string, unknown>[]): string {
  const encabezado = columnas.map(escaparCampo).join(",");
  const cuerpo = filas.map((fila) => columnas.map((c) => escaparCampo(fila[c])).join(","));
  return [encabezado, ...cuerpo].join("\r\n");
}
