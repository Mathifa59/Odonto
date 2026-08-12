-- F3.1: bucket privado de storage + tabla imagenes + RLS.
-- Convencion de ruta: clinica_id/paciente_id/archivo (el primer segmento
-- de la ruta es el tenant; las policies de storage lo verifican igual
-- que clinicas_del_usuario() en las tablas normales).

insert into storage.buckets (id, name, public)
values ('clinica-media', 'clinica-media', false)
on conflict (id) do nothing;

create policy "clinica-media: miembros leen archivos de su clinica"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'clinica-media'
    and (storage.foldername(name))[1]::uuid in (select clinicas_del_usuario())
  );

create policy "clinica-media: miembros suben archivos a su clinica"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'clinica-media'
    and (storage.foldername(name))[1]::uuid in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura((storage.foldername(name))[1]::uuid)
  );

create table if not exists imagenes (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references clinicas (id) on delete cascade,
  paciente_id uuid not null references pacientes (id) on delete cascade,
  atencion_id uuid, -- FK se agrega en F4 cuando exista la tabla atenciones
  tipo text not null check (tipo in ('radiografia', 'foto', 'documento')),
  storage_path text not null unique,
  nombre text not null,
  descripcion text,
  visible_paciente boolean not null default false,
  subida_por uuid references auth.users (id) on delete set null,
  creada_en timestamptz not null default now()
);

create index if not exists imagenes_clinica_id_idx on imagenes (clinica_id);
create index if not exists imagenes_paciente_id_idx on imagenes (paciente_id);

alter table imagenes enable row level security;

grant select, insert, update on imagenes to authenticated;

create policy "imagenes: miembros ven imagenes de su clinica"
  on imagenes for select
  using (clinica_id in (select clinicas_del_usuario()));

create policy "imagenes: miembros suben imagenes en su clinica"
  on imagenes for insert
  to authenticated
  with check (
    clinica_id in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );

create policy "imagenes: miembros editan metadata de imagenes de su clinica"
  on imagenes for update
  using (clinica_id in (select clinicas_del_usuario()))
  with check (
    clinica_id in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );

create trigger imagenes_auditoria
  after insert or update or delete on imagenes
  for each row execute function log_auditoria();
