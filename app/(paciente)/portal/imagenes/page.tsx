import { Images } from "lucide-react";

import { getPacienteActual } from "@/lib/clinica/contexto-paciente";
import { EmptyState } from "@/components/ui/empty-state";
import { PortalGaleria, type ImagenPortal } from "./portal-galeria";

const BUCKET = "clinica-media";
const URL_EXPIRACION_SEGUNDOS = 60;

export default async function PortalImagenesPage() {
  const { id: pacienteId, supabase } = await getPacienteActual();

  const { data: filas } = await supabase
    .from("imagenes_portal")
    .select("id, tipo, nombre, descripcion, storage_path, creada_en")
    .eq("paciente_id", pacienteId)
    .order("creada_en", { ascending: false });

  const imagenes: ImagenPortal[] = [];
  for (const fila of filas ?? []) {
    const { data: signed } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(fila.storage_path, URL_EXPIRACION_SEGUNDOS, {
        download: fila.nombre,
      });
    if (signed) {
      imagenes.push({
        id: fila.id,
        tipo: fila.tipo as ImagenPortal["tipo"],
        nombre: fila.nombre,
        descripcion: fila.descripcion,
        url: signed.signedUrl,
        creadaEn: fila.creada_en,
      });
    }
  }

  if (imagenes.length === 0) {
    return (
      <EmptyState
        icon={Images}
        title="Sin imágenes"
        description="Aquí verás las radiografías, fotos y documentos que tu clínica comparta contigo."
      />
    );
  }

  return <PortalGaleria imagenes={imagenes} />;
}
