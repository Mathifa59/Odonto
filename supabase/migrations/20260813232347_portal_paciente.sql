-- F7.1: vincular paciente<->usuario + vistas seguras para el portal.
--
-- Por que vistas y no policies nuevas sobre las tablas base: RLS es a
-- nivel de FILA, no de columna. Si le diéramos a los pacientes una
-- policy de SELECT directa sobre `pacientes`/`atenciones`, cualquier
-- paciente con curiosidad podría pedir la columna `notas_internas`
-- directo por la API REST (`?select=notas_internas`) y RLS se lo
-- permitiría, porque solo filtra filas, no columnas.
--
-- La solución: las tablas base NO ganan ninguna policy nueva para
-- pacientes (siguen siendo solo para miembros de la clinica). En su
-- lugar, se crean vistas (`*_portal`) que:
--   1. Son dueñas de `postgres` (no `security_invoker`), asi que al
--      evaluarse bypassan el RLS de las tablas base -- mismo mecanismo
--      que ya usan `clinicas_del_usuario()` y las demas funciones
--      security definer del proyecto.
--   2. Tienen el filtro `paciente.user_id = auth.uid()` escrito
--      directo en su propio WHERE, asi que cada paciente solo ve sus
--      propias filas.
--   3. Su lista de columnas simplemente NO INCLUYE `notas_internas`
--      (ni otros campos internos) -- no es que se oculte, es que la
--      columna no existe en el esquema que expone la vista. Nunca se
--      puede pedir una columna que la vista no tiene.
-- Los miembros de la clinica siguen usando las tablas base
-- directamente (con notas_internas incluido), como hasta ahora.

create view pacientes_portal as
select
  p.id, p.clinica_id, c.nombre as clinica_nombre, p.user_id,
  p.doc_tipo, p.doc_numero, p.nombres, p.apellidos, p.fecha_nacimiento,
  p.sexo, p.telefono, p.email, p.direccion, p.alergias, p.antecedentes,
  p.creado_en
from pacientes p
join clinicas c on c.id = p.clinica_id
where p.user_id = auth.uid()
  and p.eliminado_en is null;

create view tratamientos_portal as
select
  t.id, t.clinica_id, t.paciente_id, t.titulo, t.descripcion,
  t.pieza_dental, t.estado, t.costo_estimado, t.sesiones_planeadas,
  m.nombre as odontologo_nombre, t.inicio, t.fin, t.creado_en,
  (
    select count(*) from atenciones a
    where a.tratamiento_id = t.id
  ) as atenciones_registradas
from tratamientos t
join pacientes p on p.id = t.paciente_id
left join miembros m on m.user_id = t.odontologo_id and m.clinica_id = t.clinica_id
where p.user_id = auth.uid();

create view atenciones_portal as
select
  a.id, a.clinica_id, a.paciente_id, a.tratamiento_id, a.fecha,
  a.motivo, a.diagnostico, a.procedimiento, a.indicaciones,
  m.nombre as odontologo_nombre, a.creado_en
from atenciones a
join pacientes p on p.id = a.paciente_id
left join miembros m on m.user_id = a.odontologo_id and m.clinica_id = a.clinica_id
where p.user_id = auth.uid()
  and a.visible_paciente = true;

create view imagenes_portal as
select
  i.id, i.clinica_id, i.paciente_id, i.atencion_id, i.tipo,
  i.storage_path, i.nombre, i.descripcion, i.creada_en
from imagenes i
join pacientes p on p.id = i.paciente_id
where p.user_id = auth.uid()
  and i.visible_paciente = true;

create view recetas_portal as
select
  r.id, r.clinica_id, r.paciente_id, r.atencion_id, r.fecha,
  r.indicaciones, r.pdf_path, m.nombre as odontologo_nombre, r.creado_en
from recetas r
join pacientes p on p.id = r.paciente_id
left join miembros m on m.user_id = r.odontologo_id and m.clinica_id = r.clinica_id
where p.user_id = auth.uid();

create view citas_portal as
select
  ci.id, ci.clinica_id, ci.paciente_id, ci.inicio, ci.fin, ci.estado,
  ci.motivo, s.nombre as sede_nombre, m.nombre as odontologo_nombre
from citas ci
join pacientes p on p.id = ci.paciente_id
join sedes s on s.id = ci.sede_id
left join miembros m on m.user_id = ci.odontologo_id and m.clinica_id = ci.clinica_id
where p.user_id = auth.uid();

grant select on
  pacientes_portal, tratamientos_portal, atenciones_portal,
  imagenes_portal, recetas_portal, citas_portal
to authenticated;

-- Storage: un paciente puede leer un archivo del bucket privado solo si
-- esta referenciado por una imagen visible o una receta suyas. Se
-- resuelve con una funcion security definer (no una policy con
-- subquery directa) por la misma razon de siempre: las policies de
-- `imagenes`/`recetas` son solo para miembros, y una policy de storage
-- que subconsultara esas tablas directamente devolveria "sin filas"
-- para un paciente (RLS se lo bloquearia antes de llegar a evaluarla).
create or replace function public.paciente_puede_ver_archivo(p_storage_path text)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from imagenes i
    join pacientes p on p.id = i.paciente_id
    where i.storage_path = p_storage_path
      and i.visible_paciente = true
      and p.user_id = auth.uid()
  ) or exists (
    select 1 from recetas r
    join pacientes p on p.id = r.paciente_id
    where r.pdf_path = p_storage_path
      and p.user_id = auth.uid()
  );
$$;

grant execute on function public.paciente_puede_ver_archivo(text) to authenticated;

create policy "clinica-media: pacientes leen sus propios archivos visibles"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'clinica-media'
    and paciente_puede_ver_archivo(name)
  );
