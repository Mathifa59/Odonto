-- F6.1: recetas + receta_items + medicamentos_frecuentes + RLS.
-- receta_items lleva clinica_id propio (denormalizado) para poder usar
-- el mismo patron de RLS que el resto de tablas clinicas, en vez de
-- resolverlo con un join contra recetas en cada policy.

create table if not exists recetas (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references clinicas (id) on delete cascade,
  paciente_id uuid not null references pacientes (id) on delete cascade,
  atencion_id uuid not null references atenciones (id) on delete cascade,
  odontologo_id uuid not null references auth.users (id) on delete cascade,
  fecha timestamptz not null default now(),
  indicaciones text,
  pdf_path text,
  creado_en timestamptz not null default now()
);

create index if not exists recetas_clinica_id_idx on recetas (clinica_id);
create index if not exists recetas_paciente_id_idx on recetas (paciente_id);
create index if not exists recetas_atencion_id_idx on recetas (atencion_id);

alter table recetas enable row level security;

grant select, insert, update on recetas to authenticated;

create policy "recetas: miembros ven recetas de su clinica"
  on recetas for select
  using (clinica_id in (select clinicas_del_usuario()));

create policy "recetas: miembros crean recetas en su clinica"
  on recetas for insert
  to authenticated
  with check (
    clinica_id in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );

create policy "recetas: miembros actualizan recetas de su clinica"
  on recetas for update
  using (clinica_id in (select clinicas_del_usuario()))
  with check (
    clinica_id in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );

create trigger recetas_auditoria
  after insert or update or delete on recetas
  for each row execute function log_auditoria();

create table if not exists receta_items (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references clinicas (id) on delete cascade,
  receta_id uuid not null references recetas (id) on delete cascade,
  medicamento text not null,
  presentacion text,
  dosis text,
  frecuencia text,
  duracion text
);

create index if not exists receta_items_receta_id_idx on receta_items (receta_id);

alter table receta_items enable row level security;

grant select, insert on receta_items to authenticated;

create policy "receta_items: miembros ven items de su clinica"
  on receta_items for select
  using (clinica_id in (select clinicas_del_usuario()));

create policy "receta_items: miembros crean items en su clinica"
  on receta_items for insert
  to authenticated
  with check (
    clinica_id in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );

-- Medicamentos frecuentes por clinica (F6.2): no estaba en el modelo de
-- datos original de §3, pero F6.2 lo pide explicitamente ("con
-- medicamentos frecuentes guardados por clinica").
create table if not exists medicamentos_frecuentes (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references clinicas (id) on delete cascade,
  nombre text not null,
  presentacion text,
  dosis text,
  frecuencia text,
  duracion text,
  creado_en timestamptz not null default now(),
  unique (clinica_id, nombre)
);

alter table medicamentos_frecuentes enable row level security;

-- update ademas de insert: el formulario de receta hace upsert (on
-- conflict clinica_id,nombre) para no duplicar medicamentos frecuentes.
grant select, insert, update on medicamentos_frecuentes to authenticated;

create policy "medicamentos_frecuentes: miembros ven los de su clinica"
  on medicamentos_frecuentes for select
  using (clinica_id in (select clinicas_del_usuario()));

create policy "medicamentos_frecuentes: miembros agregan a su clinica"
  on medicamentos_frecuentes for insert
  to authenticated
  with check (
    clinica_id in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );

-- Necesaria para el upsert (on conflict clinica_id,nombre do update) que
-- usa el formulario de receta al marcar "guardar como frecuente".
create policy "medicamentos_frecuentes: miembros actualizan los de su clinica"
  on medicamentos_frecuentes for update
  using (clinica_id in (select clinicas_del_usuario()))
  with check (
    clinica_id in (select clinicas_del_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );
