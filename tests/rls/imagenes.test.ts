import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const admin = createClient(url, serviceRoleKey);
const password = "password123!";
const BUCKET = "clinica-media";

describe("Storage: aislamiento multi-tenant de archivos", () => {
  const emailA = `${randomUUID()}@example.test`;
  const emailB = `${randomUUID()}@example.test`;
  let clinicaAId: string;
  let clinicaBId: string;
  let userAId: string;
  let userBId: string;
  let pacienteAId: string;
  let pathArchivoA: string;

  beforeAll(async () => {
    const [resA, resB] = await Promise.all([
      admin.auth.admin.createUser({ email: emailA, password, email_confirm: true }),
      admin.auth.admin.createUser({ email: emailB, password, email_confirm: true }),
    ]);
    if (resA.error || !resA.data.user) throw resA.error;
    if (resB.error || !resB.data.user) throw resB.error;
    userAId = resA.data.user.id;
    userBId = resB.data.user.id;

    const [clinicaA, clinicaB] = await Promise.all([
      admin.from("clinicas").insert({ nombre: "Clinica A", slug: `a-${randomUUID()}` }).select("id").single(),
      admin.from("clinicas").insert({ nombre: "Clinica B", slug: `b-${randomUUID()}` }).select("id").single(),
    ]);
    if (clinicaA.error || !clinicaA.data) throw clinicaA.error;
    if (clinicaB.error || !clinicaB.data) throw clinicaB.error;
    clinicaAId = clinicaA.data.id;
    clinicaBId = clinicaB.data.id;

    const { error: miembrosError } = await admin.from("miembros").insert([
      { clinica_id: clinicaAId, user_id: userAId, rol: "admin", nombre: "A", email: emailA, activo: true },
      { clinica_id: clinicaBId, user_id: userBId, rol: "admin", nombre: "B", email: emailB, activo: true },
    ]);
    if (miembrosError) throw miembrosError;

    const { data: paciente, error: pacienteError } = await admin
      .from("pacientes")
      .insert({
        clinica_id: clinicaAId,
        doc_tipo: "dni",
        doc_numero: "99999999",
        nombres: "Paciente",
        apellidos: "DeA",
      })
      .select("id")
      .single();
    if (pacienteError || !paciente) throw pacienteError;
    pacienteAId = paciente.id;

    pathArchivoA = `${clinicaAId}/${pacienteAId}/${randomUUID()}.txt`;
    const { error: uploadError } = await admin.storage
      .from(BUCKET)
      .upload(pathArchivoA, new Blob(["contenido de prueba"], { type: "text/plain" }));
    if (uploadError) throw uploadError;

    const { error: imagenError } = await admin.from("imagenes").insert({
      clinica_id: clinicaAId,
      paciente_id: pacienteAId,
      tipo: "documento",
      storage_path: pathArchivoA,
      nombre: "test.txt",
    });
    if (imagenError) throw imagenError;
  });

  afterAll(async () => {
    await admin.storage.from(BUCKET).remove([pathArchivoA]);
    await admin.from("clinicas").delete().eq("id", clinicaAId);
    await admin.from("clinicas").delete().eq("id", clinicaBId);
    await admin.auth.admin.deleteUser(userAId);
    await admin.auth.admin.deleteUser(userBId);
  });

  it("un miembro de la clinica dueña puede generar una signed URL de su archivo", async () => {
    const client = createClient(url, anonKey);
    await client.auth.signInWithPassword({ email: emailA, password });

    const { data, error } = await client.storage.from(BUCKET).createSignedUrl(pathArchivoA, 60);

    expect(error).toBeNull();
    expect(data?.signedUrl).toBeTruthy();
  });

  it("un miembro de OTRA clinica no puede generar una signed URL del archivo (aislamiento)", async () => {
    const client = createClient(url, anonKey);
    await client.auth.signInWithPassword({ email: emailB, password });

    const { data, error } = await client.storage.from(BUCKET).createSignedUrl(pathArchivoA, 60);

    expect(data).toBeNull();
    expect(error).not.toBeNull();
  });

  it("un miembro de OTRA clinica no ve la fila de imagenes en la tabla", async () => {
    const client = createClient(url, anonKey);
    await client.auth.signInWithPassword({ email: emailB, password });

    const { data, error } = await client
      .from("imagenes")
      .select("id")
      .eq("storage_path", pathArchivoA);

    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("un miembro de otra clinica no puede subir un archivo bajo la ruta de otra clinica", async () => {
    const client = createClient(url, anonKey);
    await client.auth.signInWithPassword({ email: emailB, password });

    const pathIntruso = `${clinicaAId}/${pacienteAId}/${randomUUID()}.txt`;
    const { error } = await client.storage
      .from(BUCKET)
      .upload(pathIntruso, new Blob(["intruso"], { type: "text/plain" }));

    expect(error).not.toBeNull();
  });
});
