import { CalendarDays } from "lucide-react";

import { getMiembroActual } from "@/lib/clinica/contexto";
import { fechaLimaDe, formatoFechaLarga, hoyLima, rangoDiaLima } from "@/lib/fecha";
import { EmptyState } from "@/components/ui/empty-state";
import { AgendaControles } from "./agenda-controles";
import { AgendaRealtime } from "./agenda-realtime";
import { CitaCard, type CitaResumen } from "./cita-card";

function inicioDeSemana(fecha: string): Date {
  const d = new Date(`${fecha}T00:00:00-05:00`);
  const dia = d.getUTCDay(); // 0=domingo..6=sabado, en el offset ya fijado
  const diff = dia === 0 ? -6 : 1 - dia; // lunes como inicio de semana
  d.setUTCDate(d.getUTCDate() + diff);
  return d;
}

function aISOFecha(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string; vista?: string; odontologo?: string }>;
}) {
  const { fecha: fechaParam, vista: vistaParam, odontologo } = await searchParams;
  const fecha = fechaParam ?? hoyLima();
  const vista = vistaParam === "semana" ? "semana" : "dia";
  const { clinica_id, supabase } = await getMiembroActual();

  const { data: miembros } = await supabase
    .from("miembros")
    .select("user_id, nombre")
    .eq("clinica_id", clinica_id)
    .eq("activo", true);

  const nombrePorUserId = new Map((miembros ?? []).map((m) => [m.user_id, m.nombre]));
  const odontologos = (miembros ?? []).map((m) => ({ userId: m.user_id, nombre: m.nombre }));

  let desde: Date;
  let hasta: Date;
  let diasSemana: string[] = [];

  if (vista === "semana") {
    const lunes = inicioDeSemana(fecha);
    desde = new Date(`${aISOFecha(lunes)}T00:00:00-05:00`);
    hasta = new Date(desde.getTime() + 7 * 24 * 60 * 60 * 1000);
    diasSemana = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(lunes);
      d.setUTCDate(d.getUTCDate() + i);
      return aISOFecha(d);
    });
  } else {
    const rango = rangoDiaLima(fecha);
    desde = rango.desde;
    hasta = rango.hasta;
  }

  let query = supabase
    .from("citas")
    .select("id, inicio, fin, estado, motivo, paciente_id, odontologo_id, pacientes(nombres, apellidos)")
    .eq("clinica_id", clinica_id)
    .gte("inicio", desde.toISOString())
    .lt("inicio", hasta.toISOString())
    .order("inicio", { ascending: true });

  if (odontologo) query = query.eq("odontologo_id", odontologo);

  const { data: filas } = await query;

  const citas: CitaResumen[] = (filas ?? []).map((c) => {
    const paciente = c.pacientes as unknown as { nombres: string; apellidos: string } | null;
    return {
      id: c.id,
      inicio: c.inicio,
      fin: c.fin,
      estado: c.estado,
      motivo: c.motivo,
      pacienteId: c.paciente_id,
      pacienteNombre: paciente ? `${paciente.nombres} ${paciente.apellidos}` : "—",
      odontologoNombre: nombrePorUserId.get(c.odontologo_id) ?? "—",
    };
  });

  return (
    <div className="flex flex-col gap-6">
      <AgendaRealtime clinicaId={clinica_id} />
      <div>
        <h1 className="text-xl font-semibold">Agenda</h1>
        <p className="text-muted-foreground text-sm capitalize">
          {vista === "dia" ? formatoFechaLarga(desde.toISOString()) : "Semana"}
        </p>
      </div>

      <AgendaControles
        fecha={fecha}
        vista={vista}
        odontologoId={odontologo}
        odontologos={odontologos}
      />

      {vista === "dia" ? (
        citas.length > 0 ? (
          <div className="flex flex-col gap-3">
            {citas.map((c) => (
              <CitaCard key={c.id} cita={c} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={CalendarDays}
            title="Sin citas para este día"
            description="Agenda la primera cita del día."
          />
        )
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-7">
          {diasSemana.map((dia) => {
            const citasDelDia = citas.filter((c) => fechaLimaDe(c.inicio) === dia);
            return (
              <div key={dia} className="flex flex-col gap-2">
                <p className="text-muted-foreground text-center text-xs font-medium">
                  {new Date(`${dia}T00:00:00-05:00`).toLocaleDateString("es-PE", {
                    timeZone: "America/Lima",
                    weekday: "short",
                    day: "numeric",
                  })}
                </p>
                <div className="flex flex-col gap-1.5">
                  {citasDelDia.map((c) => (
                    <CitaCard key={c.id} cita={c} compacta />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
