import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const admin = createClient(url, serviceRoleKey);

describe("RLS: clinicas / miembros", () => {
  const email = `${randomUUID()}@example.test`;
  const password = "password123!";
  let userId: string;

  beforeAll(async () => {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error || !data.user) throw error ?? new Error("no user created");
    userId = data.user.id;
  });

  afterAll(async () => {
    if (userId) await admin.auth.admin.deleteUser(userId);
  });

  it("un usuario sin fila en miembros no ve ninguna clinica", async () => {
    const client = createClient(url, anonKey);
    const { error: signInError } = await client.auth.signInWithPassword({
      email,
      password,
    });
    expect(signInError).toBeNull();

    const { data, error } = await client.from("clinicas").select("id");

    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("clinicas_del_usuario() devuelve vacio para un usuario sin membresia", async () => {
    const client = createClient(url, anonKey);
    await client.auth.signInWithPassword({ email, password });

    const { data, error } = await client.rpc("clinicas_del_usuario");

    expect(error).toBeNull();
    expect(data).toEqual([]);
  });
});
