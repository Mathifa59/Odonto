import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const admin = createClient(url, serviceRoleKey);

describe("citas: restriccion de solapamiento por odontologo", () => {
  const email = `${randomUUID()}@example.test`;
  let clinicaId: string;
  let sedeId: string;
  let pacienteId: string;
  let odontologoId: string;

  beforeAll(async () => {
    const { data: user, error: userError } = await admin.auth.admin.createUser({
      email,
      password: "password123!",
      email_confirm: true,
    });
    if (userError || !user.user) throw userError;
    odontologoId = user.user.id;

    const { data: clinica, error: clinicaError } = await admin
      .from("clinicas")
      .insert({ nombre: "Clinica citas", slug: `citas-${randomUUID()}` })
      .select("id")
      .single();
    if (clinicaError || !clinica) throw clinicaError;
    clinicaId = clinica.id;

    const { data: sede, error: sedeError } = await admin
      .from("sedes")
      .insert({ clinica_id: clinicaId, nombre: "Sede test" })
      .select("id")
      .single();
    if (sedeError || !sede) throw sedeError;
    sedeId = sede.id;

    const { data: paciente, error: pacienteError } = await admin
      .from("pacientes")
      .insert({
        clinica_id: clinicaId,
        doc_tipo: "dni",
        doc_numero: "55555555",
        nombres: "Test",
        apellidos: "Citas",
      })
      .select("id")
      .single();
    if (pacienteError || !paciente) throw pacienteError;
    pacienteId = paciente.id;

    const { error: miembroError } = await admin.from("miembros").insert({
      clinica_id: clinicaId,
      user_id: odontologoId,
      rol: "odontologo",
      nombre: "Dr. Test",
      email,
      activo: true,
    });
    if (miembroError) throw miembroError;
  });

  afterAll(async () => {
    await admin.from("clinicas").delete().eq("id", clinicaId);
    await admin.auth.admin.deleteUser(odontologoId);
  });

  it("permite crear una cita", async () => {
    const { error } = await admin.from("citas").insert({
      clinica_id: clinicaId,
      sede_id: sedeId,
      paciente_id: pacienteId,
      odontologo_id: odontologoId,
      inicio: "2026-09-01T14:00:00Z",
      fin: "2026-09-01T14:30:00Z",
    });
    expect(error).toBeNull();
  });

  it("rechaza una segunda cita que se solapa con la primera para el mismo odontologo", async () => {
    const { error } = await admin.from("citas").insert({
      clinica_id: clinicaId,
      sede_id: sedeId,
      paciente_id: pacienteId,
      odontologo_id: odontologoId,
      inicio: "2026-09-01T14:15:00Z",
      fin: "2026-09-01T14:45:00Z",
    });
    expect(error).not.toBeNull();
    expect(error?.code).toBe("23P01");
  });

  it("permite una cita justo despues, sin solapamiento", async () => {
    const { error } = await admin.from("citas").insert({
      clinica_id: clinicaId,
      sede_id: sedeId,
      paciente_id: pacienteId,
      odontologo_id: odontologoId,
      inicio: "2026-09-01T14:30:00Z",
      fin: "2026-09-01T15:00:00Z",
    });
    expect(error).toBeNull();
  });

  it("una cita cancelada no bloquea el horario", async () => {
    const { data: cancelada, error: insertError } = await admin
      .from("citas")
      .insert({
        clinica_id: clinicaId,
        sede_id: sedeId,
        paciente_id: pacienteId,
        odontologo_id: odontologoId,
        inicio: "2026-09-02T10:00:00Z",
        fin: "2026-09-02T10:30:00Z",
        estado: "cancelada",
      })
      .select("id")
      .single();
    expect(insertError).toBeNull();
    expect(cancelada).not.toBeNull();

    const { error } = await admin.from("citas").insert({
      clinica_id: clinicaId,
      sede_id: sedeId,
      paciente_id: pacienteId,
      odontologo_id: odontologoId,
      inicio: "2026-09-02T10:00:00Z",
      fin: "2026-09-02T10:30:00Z",
    });
    expect(error).toBeNull();
  });
});
