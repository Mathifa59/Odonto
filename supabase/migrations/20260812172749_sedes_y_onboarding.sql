-- F1.2: tabla sedes (adelantada desde F5.1: el onboarding pide sede
-- principal) + funcion transaccional para el onboarding.

create table if not exists sedes (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references clinicas (id) on delete cascade,
  nombre text not null,
  direccion text,
  telefono text,
  creada_en timestamptz not null default now()
);

create index if not exists sedes_clinica_id_idx on sedes (clinica_id);

alter table sedes enable row level security;

grant select, insert, update on sedes to authenticated;

create policy "sedes: miembros ven sedes de su clinica"
  on sedes for select
  using (clinica_id in (select clinicas_del_usuario()));

create policy "sedes: admin gestiona sedes de su clinica"
  on sedes for all
  using (
    clinica_id in (
      select clinica_id from miembros
      where user_id = auth.uid() and activo = true and rol = 'admin'
    )
  )
  with check (
    clinica_id in (
      select clinica_id from miembros
      where user_id = auth.uid() and activo = true and rol = 'admin'
    )
  );

-- Onboarding atomico: crea clinica + primer miembro (admin) + sede
-- principal en una sola transaccion. security definer porque el alta
-- de "miembros" normalmente requiere ya ser miembro de la clinica
-- (recursion que este flujo resuelve a proposito).
create or replace function public.crear_clinica_onboarding(
  p_nombre text,
  p_ruc text,
  p_sede_nombre text,
  p_sede_direccion text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clinica_id uuid;
  v_slug text;
  v_email text;
  v_nombre_usuario text;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;

  select email, coalesce(raw_user_meta_data ->> 'nombre', email)
    into v_email, v_nombre_usuario
  from auth.users
  where id = auth.uid();

  v_slug := lower(regexp_replace(trim(p_nombre), '[^a-zA-Z0-9]+', '-', 'g'))
    || '-' || substr(gen_random_uuid()::text, 1, 6);

  insert into clinicas (nombre, ruc, slug)
  values (p_nombre, nullif(p_ruc, ''), v_slug)
  returning id into v_clinica_id;

  insert into miembros (clinica_id, user_id, rol, nombre, email)
  values (v_clinica_id, auth.uid(), 'admin', v_nombre_usuario, v_email);

  insert into sedes (clinica_id, nombre, direccion)
  values (v_clinica_id, p_sede_nombre, nullif(p_sede_direccion, ''));

  return v_clinica_id;
end;
$$;

grant execute on function public.crear_clinica_onboarding(text, text, text, text)
  to authenticated;
