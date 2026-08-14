// F8.4: pnpm seed:demo — clínica ficticia con 8 pacientes, atenciones,
// imágenes y citas, lista para una reunión de venta. Reusa el patrón de
// las suites de RLS (service_role directo, sin lib/supabase/admin.ts
// porque ese archivo importa "server-only", que revienta fuera de Next).
import { randomUUID } from "node:crypto";
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

import { generarRecetaPdf } from "../lib/recetas/pdf";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const admin = createClient(url, serviceRoleKey);

const BUCKET = "clinica-media";
const DEMO_SLUG = "demo-clinica-sonrisa";
const DEMO_PASSWORD = "Demo1234!";

// PNG 1x1 rojo — placeholder liviano, no hace falta una imagen real para
// que la galería y el export de archivos funcionen de punta a punta.
const PNG_PLACEHOLDER = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64"
);

function fechaHace(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return d.toISOString();
}

function rangoHace(dias: number, hora: string): { inicio: string; fin: string } {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  const [h, m] = hora.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  const inicio = d.toISOString();
  d.setMinutes(d.getMinutes() + 30);
  return { inicio, fin: d.toISOString() };
}

function fechaEn(dias: number, hora: string): string {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  const [h, m] = hora.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

interface PacienteDemo {
  docNumero: string;
  nombres: string;
  apellidos: string;
  telefono?: string;
  email?: string;
  direccion?: string;
  alergias?: string;
}

const PACIENTES: PacienteDemo[] = [
  { docNumero: "10234567", nombres: "Lucía", apellidos: "Ramírez Soto", telefono: "987111222", email: "lucia.ramirez@example.com", direccion: "Av. Larco 345, Miraflores" },
  { docNumero: "10234568", nombres: "Jorge", apellidos: "Huamán Torres", telefono: "987222333", alergias: "Penicilina" },
  { docNumero: "10234569", nombres: "Fiorella", apellidos: "Castillo Vega", telefono: "987333444", email: "fiorella.castillo@example.com" },
  { docNumero: "10234570", nombres: "Renato", apellidos: "Quispe Mamani", direccion: "Jr. Cusco 120, Cercado" },
  { docNumero: "10234571", nombres: "Andrea", apellidos: "Salazar Flores", telefono: "987555666", email: "andrea.salazar@example.com" },
  { docNumero: "10234572", nombres: "Diego", apellidos: "Vásquez Rojas", alergias: "Látex" },
  { docNumero: "10234573", nombres: "Camila", apellidos: "Paredes Núñez", telefono: "987777888", direccion: "Av. Arequipa 2100, Lince" },
  { docNumero: "10234574", nombres: "Sebastián", apellidos: "Delgado Chávez", email: "sebastian.delgado@example.com" },
];

async function limpiarDemoPrevio() {
  const { data: clinicaPrevia } = await admin.from("clinicas").select("id").eq("slug", DEMO_SLUG).maybeSingle();
  if (clinicaPrevia) {
    console.log(`Borrando clínica demo previa (${clinicaPrevia.id})...`);
    const { error } = await admin.from("clinicas").delete().eq("id", clinicaPrevia.id);
    if (error) throw error;
  }

  const { data: usuarios } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const usuariosDemo = (usuarios?.users ?? []).filter((u) => u.email?.endsWith("@demo.odonto.app"));
  for (const u of usuariosDemo) {
    await admin.auth.admin.deleteUser(u.id);
  }
}

async function main() {
  console.log("Sembrando clínica de demo...\n");
  await limpiarDemoPrevio();

  const { data: adminUser, error: adminUserError } = await admin.auth.admin.createUser({
    email: "carmen.rojas@demo.odonto.app",
    password: DEMO_PASSWORD,
    email_confirm: true,
  });
  if (adminUserError || !adminUser.user) throw adminUserError;

  const { data: odontologoUser, error: odontologoUserError } = await admin.auth.admin.createUser({
    email: "luis.fernandez@demo.odonto.app",
    password: DEMO_PASSWORD,
    email_confirm: true,
  });
  if (odontologoUserError || !odontologoUser.user) throw odontologoUserError;

  const { data: clinica, error: clinicaError } = await admin
    .from("clinicas")
    .insert({
      nombre: "Clínica Dental Sonrisa",
      ruc: "20601234567",
      slug: DEMO_SLUG,
      direccion: "Av. El Sol 456, San Isidro",
      telefono: "014567890",
      horario_atencion: "Lun-Vie 9:00-19:00, Sáb 9:00-13:00",
      servicios: ["Limpieza dental", "Blanqueamiento", "Endodoncia", "Ortodoncia", "Extracciones"],
      plan: "activa",
      estado: "activa",
    })
    .select("id")
    .single();
  if (clinicaError || !clinica) throw clinicaError;
  const clinicaId = clinica.id;

  const { data: sede, error: sedeError } = await admin
    .from("sedes")
    .insert({ clinica_id: clinicaId, nombre: "Sede San Isidro", direccion: "Av. El Sol 456, San Isidro" })
    .select("id")
    .single();
  if (sedeError || !sede) throw sedeError;
  const sedeId = sede.id;

  await admin.from("miembros").insert([
    {
      clinica_id: clinicaId,
      user_id: adminUser.user.id,
      rol: "admin",
      nombre: "Dra. Carmen Rojas",
      email: adminUser.user.email!,
      activo: true,
    },
    {
      clinica_id: clinicaId,
      user_id: odontologoUser.user.id,
      rol: "odontologo",
      nombre: "Dr. Luis Fernández",
      email: odontologoUser.user.email!,
      activo: true,
    },
  ]);

  const odontologos = [adminUser.user.id, odontologoUser.user.id];
  const estadosTratamiento = ["propuesto", "en_curso", "en_curso", "finalizado"];
  const estadosCitaPasada = ["atendida", "atendida", "no_asistio", "cancelada"];

  for (let i = 0; i < PACIENTES.length; i++) {
    const p = PACIENTES[i];
    const odontologoId = odontologos[i % odontologos.length];

    const { data: paciente, error: pacienteError } = await admin
      .from("pacientes")
      .insert({
        clinica_id: clinicaId,
        doc_tipo: "dni",
        doc_numero: p.docNumero,
        nombres: p.nombres,
        apellidos: p.apellidos,
        telefono: p.telefono ?? null,
        email: p.email ?? null,
        direccion: p.direccion ?? null,
        alergias: p.alergias ?? null,
      })
      .select("id")
      .single();
    if (pacienteError || !paciente) throw pacienteError;
    const pacienteId = paciente.id;

    const { data: tratamiento, error: tratamientoError } = await admin
      .from("tratamientos")
      .insert({
        clinica_id: clinicaId,
        paciente_id: pacienteId,
        odontologo_id: odontologoId,
        titulo: ["Limpieza y control", "Endodoncia pieza 26", "Ortodoncia", "Blanqueamiento dental"][i % 4],
        pieza_dental: i % 2 === 0 ? String(11 + i) : null,
        estado: estadosTratamiento[i % estadosTratamiento.length],
        sesiones_planeadas: 3 + (i % 3),
      })
      .select("id")
      .single();
    if (tratamientoError || !tratamiento) throw tratamientoError;

    const { data: atencion, error: atencionError } = await admin
      .from("atenciones")
      .insert({
        clinica_id: clinicaId,
        paciente_id: pacienteId,
        tratamiento_id: tratamiento.id,
        odontologo_id: odontologoId,
        fecha: fechaHace(3 + i),
        motivo: "Control periódico",
        diagnostico: "Sin hallazgos relevantes",
        procedimiento: "Limpieza y revisión general",
        indicaciones: "Cepillado 3 veces al día, uso de hilo dental",
        notas_internas: "Paciente puntual, sin incidencias.",
        visible_paciente: true,
      })
      .select("id")
      .single();
    if (atencionError || !atencion) throw atencionError;

    const path = `${clinicaId}/${pacienteId}/${randomUUID()}.png`;
    const { error: uploadError } = await admin.storage
      .from(BUCKET)
      .upload(path, PNG_PLACEHOLDER, { contentType: "image/png" });
    if (!uploadError) {
      await admin.from("imagenes").insert({
        clinica_id: clinicaId,
        paciente_id: pacienteId,
        atencion_id: atencion.id,
        tipo: i % 3 === 0 ? "radiografia" : "foto",
        storage_path: path,
        nombre: `${i % 3 === 0 ? "radiografia" : "foto"}-${p.docNumero}.png`,
        visible_paciente: true,
      });
    }

    // Cita pasada, con estados variados para que el dashboard no se vea vacío.
    const { inicio: inicioPasada, fin: finPasada } = rangoHace(2 + i, `${9 + i}:00`);
    const { error: citaPasadaError } = await admin.from("citas").insert({
      clinica_id: clinicaId,
      sede_id: sedeId,
      paciente_id: pacienteId,
      odontologo_id: odontologoId,
      inicio: inicioPasada,
      fin: finPasada,
      estado: estadosCitaPasada[i % estadosCitaPasada.length],
      motivo: "Control periódico",
    });
    if (citaPasadaError) throw citaPasadaError;

    // Citas de hoy para los primeros 3 pacientes, agenda futura para el resto.
    const { error: citaSiguienteError } =
      i < 3
        ? await admin.from("citas").insert({
            clinica_id: clinicaId,
            sede_id: sedeId,
            paciente_id: pacienteId,
            odontologo_id: odontologoId,
            inicio: fechaEn(0, `${9 + i * 2}:00`),
            fin: fechaEn(0, `${9 + i * 2}:30`),
            estado: i === 0 ? "confirmada" : "agendada",
            motivo: "Sesión de tratamiento",
          })
        : await admin.from("citas").insert({
            clinica_id: clinicaId,
            sede_id: sedeId,
            paciente_id: pacienteId,
            odontologo_id: odontologoId,
            inicio: fechaEn(i - 1, "10:00"),
            fin: fechaEn(i - 1, "10:30"),
            estado: "agendada",
            motivo: "Sesión de tratamiento",
          });
    if (citaSiguienteError) throw citaSiguienteError;

    // Receta con PDF para los primeros 3 pacientes.
    if (i < 3) {
      const { data: receta, error: recetaError } = await admin
        .from("recetas")
        .insert({
          clinica_id: clinicaId,
          paciente_id: pacienteId,
          atencion_id: atencion.id,
          odontologo_id: odontologoId,
          indicaciones: "Tomar con alimentos.",
        })
        .select("id, fecha")
        .single();
      if (!recetaError && receta) {
        await admin.from("receta_items").insert({
          clinica_id: clinicaId,
          receta_id: receta.id,
          medicamento: "Ibuprofeno",
          presentacion: "Tabletas 400mg",
          dosis: "1 tableta",
          frecuencia: "Cada 8 horas",
          duracion: "Por 3 días",
        });

        const pdfBuffer = await generarRecetaPdf({
          clinicaNombre: "Clínica Dental Sonrisa",
          clinicaRuc: "20601234567",
          odontologoNombre: i % 2 === 0 ? "Dra. Carmen Rojas" : "Dr. Luis Fernández",
          pacienteNombre: `${p.nombres} ${p.apellidos}`,
          pacienteDocumento: `DNI ${p.docNumero}`,
          fecha: new Date(receta.fecha).toLocaleDateString("es-PE", { dateStyle: "long" }),
          indicaciones: "Tomar con alimentos.",
          items: [
            {
              medicamento: "Ibuprofeno",
              presentacion: "Tabletas 400mg",
              dosis: "1 tableta",
              frecuencia: "Cada 8 horas",
              duracion: "Por 3 días",
            },
          ],
        });
        const pdfPath = `${clinicaId}/${pacienteId}/recetas/${receta.id}.pdf`;
        const { error: pdfUploadError } = await admin.storage
          .from(BUCKET)
          .upload(pdfPath, pdfBuffer, { contentType: "application/pdf" });
        if (!pdfUploadError) {
          await admin.from("recetas").update({ pdf_path: pdfPath }).eq("id", receta.id);
        }
      }
    }

    console.log(`  Paciente ${i + 1}/8 listo: ${p.nombres} ${p.apellidos}`);
  }

  console.log("\nClínica de demo lista.");
  console.log(`  Login admin:       ${adminUser.user.email} / ${DEMO_PASSWORD}`);
  console.log(`  Login odontólogo:  ${odontologoUser.user.email} / ${DEMO_PASSWORD}`);
  console.log(`  URL local:         http://localhost:3000/login`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Error sembrando la demo:", err);
    process.exit(1);
  });
