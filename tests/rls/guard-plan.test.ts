import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const admin = createClient(url, serviceRoleKey);
const password = "password123!";

describe("RLS: guard de plan (solo lectura)", () => {
  const email = `${randomUUID()}@example.test`;
  let clinicaId: string;
  let userId: string;
  let miembroId: string;

  beforeAll(async () => {
    const { data: user, error: userError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (userError || !user.user) throw userError;
    userId = user.user.id;

    const trialVencido = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: clinica, error: clinicaError } = await admin
      .from("clinicas")
      .insert({
        nombre: "Clinica vencida",
        slug: `test-${randomUUID()}`,
        trial_termina: trialVencido,
      })
      .select("id")
      .single();
    if (clinicaError || !clinica) throw clinicaError;
    clinicaId = clinica.id;

    const { data: miembro, error: miembroError } = await admin
      .from("miembros")
      .insert({
        clinica_id: clinicaId,
        user_id: userId,
        rol: "admin",
        nombre: "Admin vencido",
        email,
        activo: true,
      })
      .select("id")
      .single();
    if (miembroError || !miembro) throw miembroError;
    miembroId = miembro.id;
  });

  afterAll(async () => {
    await admin.from("clinicas").delete().eq("id", clinicaId);
    await admin.auth.admin.deleteUser(userId);
  });

  it("clinica_en_solo_lectura() detecta un trial vencido", async () => {
    const client = createClient(url, anonKey);
    await client.auth.signInWithPassword({ email, password });

    const { data, error } = await client.rpc("clinica_en_solo_lectura", {
      p_clinica_id: clinicaId,
    });

    expect(error).toBeNull();
    expect(data).toBe(true);
  });

  it("bloquea escrituras en miembros cuando el trial vencio (la lectura sigue funcionando)", async () => {
    const client = createClient(url, anonKey);
    await client.auth.signInWithPassword({ email, password });

    const lectura = await client.from("miembros").select("id").eq("id", miembroId);
    expect(lectura.error).toBeNull();
    expect(lectura.data).toHaveLength(1);

    const escritura = await client
      .from("miembros")
      .update({ nombre: "Cambiado" })
      .eq("id", miembroId)
      .select();

    // USING permite ver la fila (es admin de su propia clinica), pero
    // WITH CHECK rechaza la nueva fila por estar en solo lectura.
    expect(escritura.error?.message).toMatch(/row-level security/);

  });
});
