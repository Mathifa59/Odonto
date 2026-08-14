import JSZip from "jszip";

import { createClient } from "@/lib/supabase/server";
import { hoyLima } from "@/lib/fecha";
import { filasACsv } from "@/lib/exportacion/csv";

const BUCKET = "clinica-media";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("No autenticado.", { status: 401 });

  const { data: miembro } = await supabase
    .from("miembros")
    .select("clinica_id, rol, clinicas(nombre, slug)")
    .eq("user_id", user.id)
    .eq("activo", true)
    .maybeSingle();

  if (!miembro) return new Response("No encontrado.", { status: 404 });
  if (miembro.rol !== "admin") {
    return new Response("Solo un administrador puede exportar los datos de la clínica.", {
      status: 403,
    });
  }

  const clinicaId = miembro.clinica_id;
  const clinica = miembro.clinicas as unknown as { nombre: string; slug: string };

  const [
    { data: pacientes },
    { data: tratamientos },
    { data: atenciones },
    { data: citas },
    { data: recetas },
    { data: recetaItems },
    { data: imagenes },
  ] = await Promise.all([
    supabase
      .from("pacientes")
      .select(
        "id, doc_tipo, doc_numero, nombres, apellidos, fecha_nacimiento, sexo, telefono, email, direccion, alergias, antecedentes, notas_internas, creado_en, eliminado_en"
      )
      .eq("clinica_id", clinicaId),
    supabase
      .from("tratamientos")
      .select(
        "id, paciente_id, titulo, descripcion, pieza_dental, estado, costo_estimado, sesiones_planeadas, odontologo_id, inicio, fin, creado_en"
      )
      .eq("clinica_id", clinicaId),
    supabase
      .from("atenciones")
      .select(
        "id, paciente_id, tratamiento_id, cita_id, odontologo_id, fecha, motivo, diagnostico, procedimiento, indicaciones, notas_internas, visible_paciente, creado_en"
      )
      .eq("clinica_id", clinicaId),
    supabase
      .from("citas")
      .select("id, sede_id, paciente_id, odontologo_id, inicio, fin, estado, motivo, notas, creado_en")
      .eq("clinica_id", clinicaId),
    supabase
      .from("recetas")
      .select("id, paciente_id, atencion_id, odontologo_id, fecha, indicaciones, pdf_path, creado_en")
      .eq("clinica_id", clinicaId),
    supabase
      .from("receta_items")
      .select("id, receta_id, medicamento, presentacion, dosis, frecuencia, duracion")
      .eq("clinica_id", clinicaId),
    supabase
      .from("imagenes")
      .select("id, paciente_id, atencion_id, tipo, storage_path, nombre, descripcion, visible_paciente, creada_en")
      .eq("clinica_id", clinicaId),
  ]);

  const zip = new JSZip();

  zip.file("pacientes.csv", filasACsv(
    ["id", "doc_tipo", "doc_numero", "nombres", "apellidos", "fecha_nacimiento", "sexo", "telefono", "email", "direccion", "alergias", "antecedentes", "notas_internas", "creado_en", "eliminado_en"],
    pacientes ?? []
  ));
  zip.file("tratamientos.csv", filasACsv(
    ["id", "paciente_id", "titulo", "descripcion", "pieza_dental", "estado", "costo_estimado", "sesiones_planeadas", "odontologo_id", "inicio", "fin", "creado_en"],
    tratamientos ?? []
  ));
  zip.file("atenciones.csv", filasACsv(
    ["id", "paciente_id", "tratamiento_id", "cita_id", "odontologo_id", "fecha", "motivo", "diagnostico", "procedimiento", "indicaciones", "notas_internas", "visible_paciente", "creado_en"],
    atenciones ?? []
  ));
  zip.file("citas.csv", filasACsv(
    ["id", "sede_id", "paciente_id", "odontologo_id", "inicio", "fin", "estado", "motivo", "notas", "creado_en"],
    citas ?? []
  ));
  zip.file("recetas.csv", filasACsv(
    ["id", "paciente_id", "atencion_id", "odontologo_id", "fecha", "indicaciones", "pdf_path", "creado_en"],
    recetas ?? []
  ));
  zip.file("receta_items.csv", filasACsv(
    ["id", "receta_id", "medicamento", "presentacion", "dosis", "frecuencia", "duracion"],
    recetaItems ?? []
  ));
  zip.file("imagenes.csv", filasACsv(
    ["id", "paciente_id", "atencion_id", "tipo", "storage_path", "nombre", "descripcion", "visible_paciente", "creada_en"],
    imagenes ?? []
  ));

  const rutasArchivos = [
    ...(imagenes ?? []).map((i) => i.storage_path),
    ...(recetas ?? []).map((r) => r.pdf_path).filter((p): p is string => !!p),
  ];

  await Promise.all(
    rutasArchivos.map(async (path) => {
      const { data: blob } = await supabase.storage.from(BUCKET).download(path);
      if (!blob) return;
      zip.file(`archivos/${path}`, await blob.arrayBuffer());
    })
  );

  const contenido = await zip.generateAsync({ type: "nodebuffer" });
  const nombreArchivo = `export-${clinica.slug}-${hoyLima()}.zip`;

  return new Response(new Uint8Array(contenido), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${nombreArchivo}"`,
    },
  });
}
