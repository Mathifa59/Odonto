import imageCompression from "browser-image-compression";

export async function comprimirSiEsImagen(archivo: File): Promise<File> {
  if (!archivo.type.startsWith("image/")) return archivo;
  try {
    const comprimido = await imageCompression(archivo, {
      maxSizeMB: 1.5,
      maxWidthOrHeight: 2000,
      useWebWorker: true,
    });
    // browser-image-compression no siempre preserva el nombre original
    // del archivo; sin esto, el servidor guarda "blob" como nombre.
    return new File([comprimido], archivo.name, {
      type: comprimido.type || archivo.type,
    });
  } catch {
    return archivo;
  }
}
