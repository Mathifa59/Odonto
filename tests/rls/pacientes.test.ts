import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const admin = createClient(url, serviceRoleKey);
const password = "password123!";

describe("RLS: pacientes (aislamiento multi-tenant)", () => {
  const emailA = `${randomUUID()}@example.test`;
  const emailB = `${randomUUID()}@example.test`;
  let clinicaAId: string;
  let clinicaBId: string;
  let userAId: string;
  let userBId: string;
  let pacienteAId: string;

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
        doc_numero: "12345678",
        nombres: "Juan",
        apellidos: "Perez",
      })
      .select("id")
      .single();
    if (pacienteError || !paciente) throw pacienteError;
    pacienteAId = paciente.id;
  });

  afterAll(async () => {
    await admin.from("clinicas").delete().eq("id", clinicaAId);
    await admin.from("clinicas").delete().eq("id", clinicaBId);
    await admin.auth.admin.deleteUser(userAId);
    await admin.auth.admin.deleteUser(userBId);
  });

  it("un miembro ve los pacientes de su propia clinica", async () => {
    const client = createClient(url, anonKey);
    await client.auth.signInWithPassword({ email: emailA, password });

    const { data, error } = await client.from("pacientes").select("id").eq("id", pacienteAId);

    expect(error).toBeNull();
    expect(data).toEqual([{ id: pacienteAId }]);
  });

  it("un miembro de otra clinica no ve el paciente (aislamiento multi-tenant)", async () => {
    const client = createClient(url, anonKey);
    await client.auth.signInWithPassword({ email: emailB, password });

    const { data, error } = await client.from("pacientes").select("id").eq("id", pacienteAId);

    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("un miembro puede crear un paciente en su propia clinica", async () => {
    const client = createClient(url, anonKey);
    await client.auth.signInWithPassword({ email: emailA, password });

    const { data, error } = await client
      .from("pacientes")
      .insert({
        clinica_id: clinicaAId,
        doc_tipo: "dni",
        doc_numero: "87654321",
        nombres: "Maria",
        apellidos: "Lopez",
      })
      .select("id");

    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it("un miembro no puede crear un paciente en otra clinica", async () => {
    const client = createClient(url, anonKey);
    await client.auth.signInWithPassword({ email: emailA, password });

    const { error } = await client.from("pacientes").insert({
      clinica_id: clinicaBId,
      doc_tipo: "dni",
      doc_numero: "11111111",
      nombres: "Intruso",
      apellidos: "Ajeno",
    });

    expect(error).not.toBeNull();
  });
});
