-- F0.3: cimientos multi-tenant — clinicas, miembros, RLS.

create extension if not exists "pgcrypto";

create table if not exists clinicas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  ruc text,
  slug text not null unique,
  logo_url text,
  plan text not null default 'trial',
  estado text not null default 'activa' check (estado in ('activa', 'solo_lectura', 'suspendida')),
  trial_inicia timestamptz not null default now(),
  trial_termina timestamptz not null default (now() + interval '14 days'),
  creada_en timestamptz not null default now()
);

create table if not exists miembros (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references clinicas (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rol text not null check (rol in ('admin', 'odontologo', 'recepcion')),
  activo boolean not null default true,
  nombre text not null,
  email text not null,
  creado_en timestamptz not null default now(),
  unique (clinica_id, user_id)
);

create index if not exists miembros_user_id_idx on miembros (user_id);
create index if not exists miembros_clinica_id_idx on miembros (clinica_id);

-- security definer: evita recursión de RLS al consultar miembros desde
-- las policies de clinicas/miembros y del resto de tablas clínicas.
create or replace function clinicas_del_usuario()
returns setof uuid
language sql
security definer
stable
set search_path = public
as $$
  select clinica_id
  from miembros
  where user_id = auth.uid()
    and activo = true;
$$;

alter table clinicas enable row level security;
alter table miembros enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update on clinicas to authenticated;
grant select, insert, update on miembros to authenticated;

create policy "clinicas: miembros ven su clinica"
  on clinicas for select
  using (id in (select clinicas_del_usuario()));

create policy "clinicas: usuario autenticado crea su clinica"
  on clinicas for insert
  to authenticated
  with check (true);

create policy "clinicas: admin actualiza su clinica"
  on clinicas for update
  using (
    id in (
      select clinica_id from miembros
      where user_id = auth.uid() and activo = true and rol = 'admin'
    )
  );

create policy "miembros: ven miembros de su clinica"
  on miembros for select
  using (clinica_id in (select clinicas_del_usuario()));

create policy "miembros: usuario se agrega a si mismo"
  on miembros for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "miembros: admin gestiona miembros de su clinica"
  on miembros for update
  using (
    clinica_id in (
      select clinica_id from miembros
      where user_id = auth.uid() and activo = true and rol = 'admin'
    )
  );
