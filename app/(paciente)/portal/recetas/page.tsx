import { FileText } from "lucide-react";

import { getPacienteActual } from "@/lib/clinica/contexto-paciente";
import { formatoFechaLarga } from "@/lib/fecha";
import { EmptyState } from "@/components/ui/empty-state";

const BUCKET = "clinica-media";
const URL_EXPIRACION_SEGUNDOS = 60;

interface RecetaPortal {
  id: string;
  fecha: string;
  indicaciones: string | null;
  pdf_path: string | null;
  odontologo_nombre: string | null;
}

export default async function PortalRecetasPage() {
  const { id: pacienteId, supabase } = await getPacienteActual();

  const { data: recetasRaw } = await supabase
    .from("recetas_portal")
    .select("id, fecha, indicaciones, pdf_path, odontologo_nombre")
    .eq("paciente_id", pacienteId)
    .order("fecha", { ascending: false });
  const recetas = recetasRaw as RecetaPortal[] | null;

  const conUrl = await Promise.all(
    (recetas ?? []).map(async (r) => {
      let url: string | null = null;
      if (r.pdf_path) {
        const { data: signed } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(r.pdf_path, URL_EXPIRACION_SEGUNDOS, {
            download: `receta-${r.id}.pdf`,
          });
        url = signed?.signedUrl ?? null;
      }
      return { ...r, url };
    })
  );

  if (conUrl.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="Sin recetas"
        description="Aquí verás tus recetas médicas emitidas."
      />
    );
  }

  return (
    <ol className="flex flex-col gap-3">
      {conUrl.map((r) => (
        <li key={r.id} className="rounded-lg border p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">{formatoFechaLarga(r.fecha)}</p>
            {r.url && (
              <a href={r.url} className="text-primary text-sm hover:underline">
                Descargar PDF
              </a>
            )}
          </div>
          {r.odontologo_nombre && (
            <p className="text-muted-foreground text-sm">Con {r.odontologo_nombre}</p>
          )}
          {r.indicaciones && <p className="mt-1 text-sm">{r.indicaciones}</p>}
        </li>
      ))}
    </ol>
  );
}
