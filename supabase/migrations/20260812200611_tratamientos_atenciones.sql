-- F4.1: tratamientos + atenciones + RLS. Agrega la FK de
-- imagenes.atencion_id (quedo pendiente desde F3.1) y engancha el
-- trigger de auditoria generico a ambas tablas nuevas.

create table if not exists tratamientos (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references clinicas (id) on delete cascade,
  paciente_id uuid not null references pacientes (id) on delete cascade,
  titulo text not null,
  descripcion text,
  pieza_dental text,
  estado text not null default 'propuesto'
    check (estado in ('propuesto', 'en_curso', 'finalizado', 'cancelado')),
  costo_estimado numeric(10, 2),
  -- Numero de sesiones planeadas para mostrar progreso ("3 de 6 sesiones").
  -- No estaba en el modelo de datos original (§3); se agrega aqui porque
  -- F4.3 lo pide explicitamente. Nullable: si no se define, el progreso
  -- se muestra solo como "N atenciones".
  sesiones_planeadas integer check (sesiones_planeadas > 0),
  odontologo_id uuid references auth.users (id) on delete set null,
  inicio date,
  fin date,
  creado_en timestamptz not null default now()
);

create index if not exists tratamientos_clinica_id_idx on tratamientos (clinica_id);
create index if not exists tratamientos_paciente_id_idx on tratamientos (paciente_id);

alter table tratamientos enable row level security;

grant select, insert, update on tratamientos to authenticated;

create policy "tratamientos: miembros ven tratamientos de su clinica"
  on tratamientos for select
  using (clinica_id in (select clinicas_del_usuario()));

create policy "tratamientos: miembros crean tratamientos en su clinica"
  on tratamientos for insert
  to authenticated
  with check (
    clinica_id in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );

create policy "tratamientos: miembros editan tratamientos de su clinica"
  on tratamientos for update
  using (clinica_id in (select clinicas_del_usuario()))
  with check (
    clinica_id in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );

create trigger tratamientos_auditoria
  after insert or update or delete on tratamientos
  for each row execute function log_auditoria();

create table if not exists atenciones (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references clinicas (id) on delete cascade,
  paciente_id uuid not null references pacientes (id) on delete cascade,
  tratamiento_id uuid references tratamientos (id) on delete set null,
  cita_id uuid, -- FK se agrega en F5 cuando exista la tabla citas
  odontologo_id uuid references auth.users (id) on delete set null,
  fecha timestamptz not null default now(),
  motivo text,
  diagnostico text,
  procedimiento text,
  indicaciones text,
  notas_internas text,
  visible_paciente boolean not null default true,
  creado_en timestamptz not null default now()
);

create index if not exists atenciones_clinica_id_idx on atenciones (clinica_id);
create index if not exists atenciones_paciente_id_idx on atenciones (paciente_id);
create index if not exists atenciones_tratamiento_id_idx on atenciones (tratamiento_id);

alter table atenciones enable row level security;

grant select, insert, update on atenciones to authenticated;

create policy "atenciones: miembros ven atenciones de su clinica"
  on atenciones for select
  using (clinica_id in (select clinicas_del_usuario()));

create policy "atenciones: miembros crean atenciones en su clinica"
  on atenciones for insert
  to authenticated
  with check (
    clinica_id in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );

create policy "atenciones: miembros editan atenciones de su clinica"
  on atenciones for update
  using (clinica_id in (select clinicas_del_usuario()))
  with check (
    clinica_id in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );

create trigger atenciones_auditoria
  after insert or update or delete on atenciones
  for each row execute function log_auditoria();

alter table imagenes
  add constraint imagenes_atencion_id_fkey
  foreign key (atencion_id) references atenciones (id) on delete set null;
