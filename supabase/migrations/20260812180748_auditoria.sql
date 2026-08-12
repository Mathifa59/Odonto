-- F2.5: tabla auditoria + trigger generico. Se engancha a pacientes ahora;
-- atenciones/recetas/imagenes (F3/F4/F6) deben reusar la misma funcion
-- log_auditoria() cuando se creen.

create table if not exists auditoria (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references clinicas (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  tabla text not null,
  registro_id uuid not null,
  accion text not null check (accion in ('insert', 'update', 'delete')),
  datos_antes jsonb,
  datos_despues jsonb,
  creada_en timestamptz not null default now()
);

create index if not exists auditoria_clinica_id_idx on auditoria (clinica_id);
create index if not exists auditoria_registro_id_idx on auditoria (registro_id);

alter table auditoria enable row level security;

grant select on auditoria to authenticated;

create policy "auditoria: admin ve auditoria de su clinica"
  on auditoria for select
  using (clinica_id in (select clinicas_admin_de_usuario()));

-- security definer + dueño postgres: escribe en auditoria sin pasar por
-- RLS ni por los grants de "authenticated" (que a proposito no tiene
-- insert/update/delete sobre esta tabla).
create or replace function public.log_auditoria()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into auditoria (clinica_id, user_id, tabla, registro_id, accion, datos_antes, datos_despues)
  values (
    coalesce(new.clinica_id, old.clinica_id),
    auth.uid(),
    TG_TABLE_NAME,
    coalesce(new.id, old.id),
    lower(TG_OP),
    case when TG_OP in ('update', 'delete') then to_jsonb(old) else null end,
    case when TG_OP in ('insert', 'update') then to_jsonb(new) else null end
  );
  return coalesce(new, old);
end;
$$;

create trigger pacientes_auditoria
  after insert or update or delete on pacientes
  for each row execute function log_auditoria();
