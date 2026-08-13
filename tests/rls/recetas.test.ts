import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const admin = createClient(url, serviceRoleKey);
const password = "password123!";

describe("recetas: emision y medicamentos frecuentes", () => {
  const email = `${randomUUID()}@example.test`;
  let clinicaId: string;
  let pacienteId: string;
  let atencionId: string;
  let userId: string;

  beforeAll(async () => {
    const { data: user, error: userError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (userError || !user.user) throw userError;
    userId = user.user.id;

    const { data: clinica, error: clinicaError } = await admin
      .from("clinicas")
      .insert({ nombre: "Clinica recetas", slug: `recetas-${randomUUID()}` })
      .select("id")
      .single();
    if (clinicaError || !clinica) throw clinicaError;
    clinicaId = clinica.id;

    const { error: miembroError } = await admin.from("miembros").insert({
      clinica_id: clinicaId,
      user_id: userId,
      rol: "odontologo",
      nombre: "Dr. Test",
      email,
      activo: true,
    });
    if (miembroError) throw miembroError;

    const { data: paciente, error: pacienteError } = await admin
      .from("pacientes")
      .insert({
        clinica_id: clinicaId,
        doc_tipo: "dni",
        doc_numero: "77777777",
        nombres: "Test",
        apellidos: "Recetas",
      })
      .select("id")
      .single();
    if (pacienteError || !paciente) throw pacienteError;
    pacienteId = paciente.id;

    const { data: atencion, error: atencionError } = await admin
      .from("atenciones")
      .insert({
        clinica_id: clinicaId,
        paciente_id: pacienteId,
        odontologo_id: userId,
        motivo: "Dolor",
      })
      .select("id")
      .single();
    if (atencionError || !atencion) throw atencionError;
    atencionId = atencion.id;
  });

  afterAll(async () => {
    await admin.from("clinicas").delete().eq("id", clinicaId);
    await admin.auth.admin.deleteUser(userId);
  });

  it("un miembro puede crear una receta con items en su clinica", async () => {
    const client = createClient(url, anonKey);
    await client.auth.signInWithPassword({ email, password });

    const { data: receta, error } = await client
      .from("recetas")
      .insert({
        clinica_id: clinicaId,
        paciente_id: pacienteId,
        atencion_id: atencionId,
        odontologo_id: userId,
        indicaciones: "Reposo",
      })
      .select("id")
      .single();

    expect(error).toBeNull();
    expect(receta).not.toBeNull();

    const { error: itemError } = await client.from("receta_items").insert({
      clinica_id: clinicaId,
      receta_id: receta!.id,
      medicamento: "Ibuprofeno",
    });
    expect(itemError).toBeNull();
  });

  it("upsert en medicamentos_frecuentes funciona (regresion: faltaba GRANT UPDATE)", async () => {
    const client = createClient(url, anonKey);
    await client.auth.signInWithPassword({ email, password });

    const nombre = `Amoxicilina-${randomUUID()}`;

    const primero = await client
      .from("medicamentos_frecuentes")
      .upsert(
        { clinica_id: clinicaId, nombre, dosis: "500mg" },
        { onConflict: "clinica_id,nombre" }
      )
      .select("id");
    expect(primero.error).toBeNull();

    // Un segundo upsert con el mismo (clinica_id, nombre) fuerza la rama
    // UPDATE del upsert, que es la que fallaba sin el GRANT UPDATE.
    const segundo = await client
      .from("medicamentos_frecuentes")
      .upsert(
        { clinica_id: clinicaId, nombre, dosis: "1000mg" },
        { onConflict: "clinica_id,nombre" }
      )
      .select("dosis");

    expect(segundo.error).toBeNull();
    expect(segundo.data?.[0]?.dosis).toBe("1000mg");
  });
});
