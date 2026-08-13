import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const admin = createClient(url, serviceRoleKey);
const password = "password123!";
const BUCKET = "clinica-media";

describe("F7.4: fuga de datos del portal del paciente", () => {
  const emailPacienteA = `${randomUUID()}@example.test`;
  const emailPacienteA2 = `${randomUUID()}@example.test`;
  const emailPacienteB = `${randomUUID()}@example.test`;
  const emailOdontologo = `${randomUUID()}@example.test`;

  let clinicaAId: string;
  let clinicaBId: string;
  let sedeAId: string;
  let odontologoId: string;
  let userPacienteAId: string;
  let userPacienteA2Id: string;
  let userPacienteBId: string;
  let pacienteAId: string;
  let tratamientoAId: string;
  let atencionAId: string;
  let atencionOcultaAId: string;
  let imagenAId: string;
  let imagenOcultaAId: string;
  let recetaAId: string;
  let citaAId: string;
  let pathImagenA: string;
  let pathImagenOcultaA: string;
  let pathRecetaA: string;

  beforeAll(async () => {
    const [resA, resA2, resB, resOdo] = await Promise.all([
      admin.auth.admin.createUser({ email: emailPacienteA, password, email_confirm: true }),
      admin.auth.admin.createUser({ email: emailPacienteA2, password, email_confirm: true }),
      admin.auth.admin.createUser({ email: emailPacienteB, password, email_confirm: true }),
      admin.auth.admin.createUser({ email: emailOdontologo, password, email_confirm: true }),
    ]);
    if (resA.error || !resA.data.user) throw resA.error;
    if (resA2.error || !resA2.data.user) throw resA2.error;
    if (resB.error || !resB.data.user) throw resB.error;
    if (resOdo.error || !resOdo.data.user) throw resOdo.error;
    userPacienteAId = resA.data.user.id;
    userPacienteA2Id = resA2.data.user.id;
    userPacienteBId = resB.data.user.id;
    odontologoId = resOdo.data.user.id;

    const [clinicaA, clinicaB] = await Promise.all([
      admin.from("clinicas").insert({ nombre: "Clinica Portal A", slug: `portal-a-${randomUUID()}` }).select("id").single(),
      admin.from("clinicas").insert({ nombre: "Clinica Portal B", slug: `portal-b-${randomUUID()}` }).select("id").single(),
    ]);
    if (clinicaA.error || !clinicaA.data) throw clinicaA.error;
    if (clinicaB.error || !clinicaB.data) throw clinicaB.error;
    clinicaAId = clinicaA.data.id;
    clinicaBId = clinicaB.data.id;

    const { data: sede, error: sedeError } = await admin
      .from("sedes")
      .insert({ clinica_id: clinicaAId, nombre: "Sede Portal Test" })
      .select("id")
      .single();
    if (sedeError || !sede) throw sedeError;
    sedeAId = sede.id;

    const { error: miembroError } = await admin.from("miembros").insert({
      clinica_id: clinicaAId,
      user_id: odontologoId,
      rol: "odontologo",
      nombre: "Dr. Portal",
      email: emailOdontologo,
      activo: true,
    });
    if (miembroError) throw miembroError;

    const [pacienteA, pacienteA2, pacienteB] = await Promise.all([
      admin
        .from("pacientes")
        .insert({
          clinica_id: clinicaAId,
          doc_tipo: "dni",
          doc_numero: "11111111",
          nombres: "Paciente",
          apellidos: "A",
          user_id: userPacienteAId,
          notas_internas: "SECRETO: paciente A conflictivo",
        })
        .select("id")
        .single(),
      admin
        .from("pacientes")
        .insert({
          clinica_id: clinicaAId,
          doc_tipo: "dni",
          doc_numero: "22222222",
          nombres: "Paciente",
          apellidos: "A2",
          user_id: userPacienteA2Id,
        })
        .select("id")
        .single(),
      admin
        .from("pacientes")
        .insert({
          clinica_id: clinicaBId,
          doc_tipo: "dni",
          doc_numero: "33333333",
          nombres: "Paciente",
          apellidos: "B",
          user_id: userPacienteBId,
        })
        .select("id")
        .single(),
    ]);
    if (pacienteA.error || !pacienteA.data) throw pacienteA.error;
    if (pacienteA2.error || !pacienteA2.data) throw pacienteA2.error;
    if (pacienteB.error || !pacienteB.data) throw pacienteB.error;
    pacienteAId = pacienteA.data.id;

    const { data: tratamiento, error: tratamientoError } = await admin
      .from("tratamientos")
      .insert({
        clinica_id: clinicaAId,
        paciente_id: pacienteAId,
        odontologo_id: odontologoId,
        titulo: "Tratamiento portal test",
        sesiones_planeadas: 3,
      })
      .select("id")
      .single();
    if (tratamientoError || !tratamiento) throw tratamientoError;
    tratamientoAId = tratamiento.id;

    const [atencion, atencionOculta] = await Promise.all([
      admin
        .from("atenciones")
        .insert({
          clinica_id: clinicaAId,
          paciente_id: pacienteAId,
          tratamiento_id: tratamientoAId,
          odontologo_id: odontologoId,
          fecha: "2026-08-13",
          motivo: "Motivo visible",
          notas_internas: "SECRETO: no debe verse en el portal",
          visible_paciente: true,
        })
        .select("id")
        .single(),
      admin
        .from("atenciones")
        .insert({
          clinica_id: clinicaAId,
          paciente_id: pacienteAId,
          odontologo_id: odontologoId,
          fecha: "2026-08-13",
          motivo: "Atencion oculta al paciente",
          visible_paciente: false,
        })
        .select("id")
        .single(),
    ]);
    if (atencion.error || !atencion.data) throw atencion.error;
    if (atencionOculta.error || !atencionOculta.data) throw atencionOculta.error;
    atencionAId = atencion.data.id;
    atencionOcultaAId = atencionOculta.data.id;

    pathImagenA = `${clinicaAId}/${pacienteAId}/${randomUUID()}.txt`;
    pathImagenOcultaA = `${clinicaAId}/${pacienteAId}/${randomUUID()}.txt`;
    const [uploadVisible, uploadOculta] = await Promise.all([
      admin.storage.from(BUCKET).upload(pathImagenA, new Blob(["visible"], { type: "text/plain" })),
      admin.storage.from(BUCKET).upload(pathImagenOcultaA, new Blob(["oculta"], { type: "text/plain" })),
    ]);
    if (uploadVisible.error) throw uploadVisible.error;
    if (uploadOculta.error) throw uploadOculta.error;

    const [imagen, imagenOculta] = await Promise.all([
      admin
        .from("imagenes")
        .insert({
          clinica_id: clinicaAId,
          paciente_id: pacienteAId,
          tipo: "documento",
          storage_path: pathImagenA,
          nombre: "visible.txt",
          visible_paciente: true,
        })
        .select("id")
        .single(),
      admin
        .from("imagenes")
        .insert({
          clinica_id: clinicaAId,
          paciente_id: pacienteAId,
          tipo: "documento",
          storage_path: pathImagenOcultaA,
          nombre: "oculta.txt",
          visible_paciente: false,
        })
        .select("id")
        .single(),
    ]);
    if (imagen.error || !imagen.data) throw imagen.error;
    if (imagenOculta.error || !imagenOculta.data) throw imagenOculta.error;
    imagenAId = imagen.data.id;
    imagenOcultaAId = imagenOculta.data.id;

    pathRecetaA = `${clinicaAId}/${pacienteAId}/recetas/${randomUUID()}.pdf`;
    const uploadReceta = await admin.storage
      .from(BUCKET)
      .upload(pathRecetaA, new Blob(["%PDF-1.4 test"], { type: "application/pdf" }));
    if (uploadReceta.error) throw uploadReceta.error;

    const { data: receta, error: recetaError } = await admin
      .from("recetas")
      .insert({
        clinica_id: clinicaAId,
        paciente_id: pacienteAId,
        atencion_id: atencionAId,
        odontologo_id: odontologoId,
        fecha: "2026-08-13",
        indicaciones: "Tomar con alimentos",
        pdf_path: pathRecetaA,
      })
      .select("id")
      .single();
    if (recetaError || !receta) throw recetaError;
    recetaAId = receta.id;

    const { data: cita, error: citaError } = await admin
      .from("citas")
      .insert({
        clinica_id: clinicaAId,
        sede_id: sedeAId,
        paciente_id: pacienteAId,
        odontologo_id: odontologoId,
        inicio: "2026-09-10T14:00:00Z",
        fin: "2026-09-10T14:30:00Z",
        motivo: "Control",
        notas: "SECRETO: notas internas de agenda",
      })
      .select("id")
      .single();
    if (citaError || !cita) throw citaError;
    citaAId = cita.id;
  });

  afterAll(async () => {
    await admin.storage.from(BUCKET).remove([pathImagenA, pathImagenOcultaA, pathRecetaA]);
    await admin.from("clinicas").delete().eq("id", clinicaAId);
    await admin.from("clinicas").delete().eq("id", clinicaBId);
    await admin.auth.admin.deleteUser(userPacienteAId);
    await admin.auth.admin.deleteUser(userPacienteA2Id);
    await admin.auth.admin.deleteUser(userPacienteBId);
    await admin.auth.admin.deleteUser(odontologoId);
  });

  async function loginComo(email: string) {
    const client = createClient(url, anonKey);
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return client;
  }

  it("el paciente ve su propia ficha via pacientes_portal", async () => {
    const client = await loginComo(emailPacienteA);
    const { data, error } = await client.from("pacientes_portal").select("*").single();
    expect(error).toBeNull();
    expect(data?.id).toBe(pacienteAId);
    expect(data?.nombres).toBe("Paciente");
  });

  it("pacientes_portal NO incluye notas_internas como columna (no solo oculta, no existe)", async () => {
    const client = await loginComo(emailPacienteA);
    const { error } = await client.from("pacientes_portal").select("notas_internas");
    expect(error).not.toBeNull();
  });

  it("atenciones_portal NO incluye notas_internas como columna", async () => {
    const client = await loginComo(emailPacienteA);
    const { error } = await client.from("atenciones_portal").select("notas_internas");
    expect(error).not.toBeNull();
  });

  it("citas_portal NO incluye la columna notas (interna de agenda)", async () => {
    const client = await loginComo(emailPacienteA);
    const { error } = await client.from("citas_portal").select("notas");
    expect(error).not.toBeNull();
  });

  it("el paciente ve solo las atenciones marcadas visible_paciente=true", async () => {
    const client = await loginComo(emailPacienteA);
    const { data, error } = await client
      .from("atenciones_portal")
      .select("id, motivo")
      .eq("paciente_id", pacienteAId);
    expect(error).toBeNull();
    const ids = (data ?? []).map((a) => a.id);
    expect(ids).toContain(atencionAId);
    expect(ids).not.toContain(atencionOcultaAId);
  });

  it("el paciente ve solo las imagenes marcadas visible_paciente=true", async () => {
    const client = await loginComo(emailPacienteA);
    const { data, error } = await client
      .from("imagenes_portal")
      .select("id")
      .eq("paciente_id", pacienteAId);
    expect(error).toBeNull();
    const ids = (data ?? []).map((i) => i.id);
    expect(ids).toContain(imagenAId);
    expect(ids).not.toContain(imagenOcultaAId);
  });

  it("el paciente puede generar una signed URL de su imagen visible", async () => {
    const client = await loginComo(emailPacienteA);
    const { data, error } = await client.storage.from(BUCKET).createSignedUrl(pathImagenA, 60);
    expect(error).toBeNull();
    expect(data?.signedUrl).toBeTruthy();
  });

  it("el paciente NO puede generar una signed URL de una imagen NO visible para el paciente", async () => {
    const client = await loginComo(emailPacienteA);
    const { data, error } = await client.storage.from(BUCKET).createSignedUrl(pathImagenOcultaA, 60);
    expect(data).toBeNull();
    expect(error).not.toBeNull();
  });

  it("el paciente puede generar una signed URL del PDF de su propia receta", async () => {
    const client = await loginComo(emailPacienteA);
    const { data, error } = await client.storage.from(BUCKET).createSignedUrl(pathRecetaA, 60);
    expect(error).toBeNull();
    expect(data?.signedUrl).toBeTruthy();
  });

  it("el paciente ve su propia cita en citas_portal", async () => {
    const client = await loginComo(emailPacienteA);
    const { data, error } = await client.from("citas_portal").select("id, motivo").eq("id", citaAId).single();
    expect(error).toBeNull();
    expect(data?.motivo).toBe("Control");
  });

  it("el paciente ve su propia receta en recetas_portal", async () => {
    const client = await loginComo(emailPacienteA);
    const { data, error } = await client
      .from("recetas_portal")
      .select("id")
      .eq("id", recetaAId)
      .single();
    expect(error).toBeNull();
    expect(data?.id).toBe(recetaAId);
  });

  it("el paciente ve su propio tratamiento en tratamientos_portal", async () => {
    const client = await loginComo(emailPacienteA);
    const { data, error } = await client
      .from("tratamientos_portal")
      .select("id, atenciones_registradas")
      .eq("id", tratamientoAId)
      .single();
    expect(error).toBeNull();
    expect(data?.id).toBe(tratamientoAId);
  });

  it("un paciente NO ve las filas de otro paciente de la MISMA clinica (aislamiento paciente-paciente)", async () => {
    const clientA2 = await loginComo(emailPacienteA2);

    const [pacientes, tratamientos, atenciones, imagenes, recetas, citas] = await Promise.all([
      clientA2.from("pacientes_portal").select("id").eq("id", pacienteAId),
      clientA2.from("tratamientos_portal").select("id").eq("id", tratamientoAId),
      clientA2.from("atenciones_portal").select("id").eq("id", atencionAId),
      clientA2.from("imagenes_portal").select("id").eq("id", imagenAId),
      clientA2.from("recetas_portal").select("id").eq("id", recetaAId),
      clientA2.from("citas_portal").select("id").eq("id", citaAId),
    ]);

    expect(pacientes.data).toEqual([]);
    expect(tratamientos.data).toEqual([]);
    expect(atenciones.data).toEqual([]);
    expect(imagenes.data).toEqual([]);
    expect(recetas.data).toEqual([]);
    expect(citas.data).toEqual([]);
  });

  it("un paciente de OTRA clinica no ve nada del paciente A (aislamiento entre clinicas)", async () => {
    const clientB = await loginComo(emailPacienteB);

    const [pacientes, tratamientos, atenciones, imagenes, recetas, citas] = await Promise.all([
      clientB.from("pacientes_portal").select("id").eq("id", pacienteAId),
      clientB.from("tratamientos_portal").select("id").eq("id", tratamientoAId),
      clientB.from("atenciones_portal").select("id").eq("id", atencionAId),
      clientB.from("imagenes_portal").select("id").eq("id", imagenAId),
      clientB.from("recetas_portal").select("id").eq("id", recetaAId),
      clientB.from("citas_portal").select("id").eq("id", citaAId),
    ]);

    expect(pacientes.data).toEqual([]);
    expect(tratamientos.data).toEqual([]);
    expect(atenciones.data).toEqual([]);
    expect(imagenes.data).toEqual([]);
    expect(recetas.data).toEqual([]);
    expect(citas.data).toEqual([]);
  });

  it("un paciente de otra clinica no puede generar una signed URL del archivo del paciente A", async () => {
    const clientB = await loginComo(emailPacienteB);
    const { data, error } = await clientB.storage.from(BUCKET).createSignedUrl(pathImagenA, 60);
    expect(data).toBeNull();
    expect(error).not.toBeNull();
  });

  it("un paciente no puede leer las tablas base directamente (pacientes/atenciones/tratamientos/imagenes/recetas/citas)", async () => {
    const client = await loginComo(emailPacienteA);

    const [pacientes, atenciones, tratamientos, imagenes, recetas, citas] = await Promise.all([
      client.from("pacientes").select("id").eq("id", pacienteAId),
      client.from("atenciones").select("id").eq("id", atencionAId),
      client.from("tratamientos").select("id").eq("id", tratamientoAId),
      client.from("imagenes").select("id").eq("id", imagenAId),
      client.from("recetas").select("id").eq("id", recetaAId),
      client.from("citas").select("id").eq("id", citaAId),
    ]);

    expect(pacientes.data).toEqual([]);
    expect(atenciones.data).toEqual([]);
    expect(tratamientos.data).toEqual([]);
    expect(imagenes.data).toEqual([]);
    expect(recetas.data).toEqual([]);
    expect(citas.data).toEqual([]);
  });

  it("un usuario autenticado sin ficha de paciente no ve ninguna fila en pacientes_portal", async () => {
    const { data: user, error: userError } = await admin.auth.admin.createUser({
      email: `${randomUUID()}@example.test`,
      password,
      email_confirm: true,
    });
    if (userError || !user.user) throw userError;

    try {
      const client = createClient(url, anonKey);
      await client.auth.signInWithPassword({ email: user.user.email!, password });
      const { data, error } = await client.from("pacientes_portal").select("id");
      expect(error).toBeNull();
      expect(data).toEqual([]);
    } finally {
      await admin.auth.admin.deleteUser(user.user.id);
    }
  });
});
