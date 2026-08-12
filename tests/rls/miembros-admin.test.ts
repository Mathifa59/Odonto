import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const admin = createClient(url, serviceRoleKey);
const password = "password123!";

describe("RLS: admin gestiona miembros (sin recursion)", () => {
  const emailAdmin = `${randomUUID()}@example.test`;
  const emailOtro = `${randomUUID()}@example.test`;
  let clinicaId: string;
  let userAdminId: string;
  let userOtroId: string;
  let miembroAdminId: string;
  let miembroOtroId: string;

  beforeAll(async () => {
    const [resAdmin, resOtro] = await Promise.all([
      admin.auth.admin.createUser({
        email: emailAdmin,
        password,
        email_confirm: true,
      }),
      admin.auth.admin.createUser({
        email: emailOtro,
        password,
        email_confirm: true,
      }),
    ]);
    if (resAdmin.error || !resAdmin.data.user) throw resAdmin.error;
    if (resOtro.error || !resOtro.data.user) throw resOtro.error;
    userAdminId = resAdmin.data.user.id;
    userOtroId = resOtro.data.user.id;

    const { data: clinica, error: clinicaError } = await admin
      .from("clinicas")
      .insert({ nombre: "Clinica de prueba", slug: `test-${randomUUID()}` })
      .select("id")
      .single();
    if (clinicaError || !clinica) throw clinicaError;
    clinicaId = clinica.id;

    const { error: miembrosError } = await admin.from("miembros").insert([
      {
        clinica_id: clinicaId,
        user_id: userAdminId,
        rol: "admin",
        nombre: "Admin",
        email: emailAdmin,
        activo: true,
      },
      {
        clinica_id: clinicaId,
        user_id: userOtroId,
        rol: "odontologo",
        nombre: "Otro",
        email: emailOtro,
        activo: true,
      },
    ]);
    if (miembrosError) throw miembrosError;

    const { data: miembroAdmin } = await admin
      .from("miembros")
      .select("id")
      .eq("user_id", userAdminId)
      .single();
    miembroAdminId = miembroAdmin!.id;

    const { data: miembroOtro } = await admin
      .from("miembros")
      .select("id")
      .eq("user_id", userOtroId)
      .single();
    miembroOtroId = miembroOtro!.id;
  });

  afterAll(async () => {
    await admin.from("clinicas").delete().eq("id", clinicaId);
    await admin.auth.admin.deleteUser(userAdminId);
    await admin.auth.admin.deleteUser(userOtroId);
  });

  it("un admin puede desactivar a otro miembro de su clinica sin error de recursion", async () => {
    const client = createClient(url, anonKey);
    await client.auth.signInWithPassword({ email: emailAdmin, password });

    const { data, error } = await client
      .from("miembros")
      .update({ activo: false })
      .eq("id", miembroOtroId)
      .select("activo");

    expect(error).toBeNull();
    expect(data).toEqual([{ activo: false }]);
  });

  it("un miembro sin rol admin no puede modificar a otros miembros", async () => {
    const client = createClient(url, anonKey);
    await client.auth.signInWithPassword({ email: emailOtro, password });

    const { data, error } = await client
      .from("miembros")
      .update({ activo: false })
      .eq("id", miembroAdminId)
      .select("activo");

    // RLS bloquea silenciosamente: sin error, pero tampoco filas afectadas.
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });
});
