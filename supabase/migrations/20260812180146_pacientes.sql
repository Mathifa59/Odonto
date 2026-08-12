-- F2.1: tabla pacientes + RLS + indices (incluye guard de plan de F1.4).

create extension if not exists pg_trgm;

create table if not exists pacientes (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references clinicas (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  doc_tipo text not null default 'dni',
  doc_numero text not null,
  nombres text not null,
  apellidos text not null,
  fecha_nacimiento date,
  sexo text check (sexo in ('m', 'f', 'otro')),
  telefono text,
  email text,
  direccion text,
  alergias text,
  antecedentes text,
  notas_internas text,
  creado_por uuid references auth.users (id) on delete set null,
  creado_en timestamptz not null default now(),
  eliminado_en timestamptz
);

create index if not exists pacientes_clinica_id_idx on pacientes (clinica_id);
create unique index if not exists pacientes_clinica_doc_activo_idx
  on pacientes (clinica_id, doc_numero)
  where eliminado_en is null;
create index if not exists pacientes_nombre_trgm_idx
  on pacientes using gin ((nombres || ' ' || apellidos) gin_trgm_ops);

alter table pacientes enable row level security;

grant select, insert, update on pacientes to authenticated;

create policy "pacientes: miembros ven pacientes de su clinica"
  on pacientes for select
  using (clinica_id in (select clinicas_del_usuario()));

create policy "pacientes: miembros crean pacientes en su clinica"
  on pacientes for insert
  to authenticated
  with check (
    clinica_id in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );

create policy "pacientes: miembros editan pacientes de su clinica"
  on pacientes for update
  using (clinica_id in (select clinicas_del_usuario()))
  with check (
    clinica_id in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );
