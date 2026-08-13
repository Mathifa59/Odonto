-- F5.1: tabla citas + restriccion de solapamiento por odontologo + RLS.
-- La tabla sedes ya existia desde F1.2 (el onboarding la necesitaba).
-- Agrega la FK de atenciones.cita_id (quedo pendiente desde F4.1) y
-- engancha el trigger de auditoria generico.

create extension if not exists btree_gist;

create table if not exists citas (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references clinicas (id) on delete cascade,
  sede_id uuid not null references sedes (id) on delete cascade,
  paciente_id uuid not null references pacientes (id) on delete cascade,
  odontologo_id uuid not null references auth.users (id) on delete cascade,
  inicio timestamptz not null,
  fin timestamptz not null,
  estado text not null default 'agendada'
    check (estado in ('agendada', 'confirmada', 'atendida', 'no_asistio', 'cancelada')),
  motivo text,
  notas text,
  creado_en timestamptz not null default now(),
  constraint citas_fin_despues_de_inicio check (fin > inicio)
);

-- Un odontologo no puede tener dos citas activas que se solapen en el
-- tiempo. Las canceladas no cuentan (permite reusar el horario).
alter table citas
  add constraint citas_sin_solapamiento
  exclude using gist (
    odontologo_id with =,
    tstzrange(inicio, fin) with &&
  )
  where (estado <> 'cancelada');

create index if not exists citas_clinica_id_idx on citas (clinica_id);
create index if not exists citas_sede_id_idx on citas (sede_id);
create index if not exists citas_paciente_id_idx on citas (paciente_id);
create index if not exists citas_odontologo_id_idx on citas (odontologo_id);
create index if not exists citas_inicio_idx on citas (inicio);

alter table citas enable row level security;

grant select, insert, update on citas to authenticated;

create policy "citas: miembros ven citas de su clinica"
  on citas for select
  using (clinica_id in (select clinicas_del_usuario()));

create policy "citas: miembros crean citas en su clinica"
  on citas for insert
  to authenticated
  with check (
    clinica_id in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );

create policy "citas: miembros editan citas de su clinica"
  on citas for update
  using (clinica_id in (select clinicas_del_usuario()))
  with check (
    clinica_id in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );

create trigger citas_auditoria
  after insert or update or delete on citas
  for each row execute function log_auditoria();

alter table atenciones
  add constraint atenciones_cita_id_fkey
  foreign key (cita_id) references citas (id) on delete set null;

-- F5.4: publicar citas para Supabase Realtime (respeta RLS al suscribirse).
alter publication supabase_realtime add table citas;
