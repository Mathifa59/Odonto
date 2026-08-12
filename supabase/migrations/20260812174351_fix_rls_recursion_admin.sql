-- F1.3 fix: las policies de UPDATE de "admin" (clinicas, miembros, sedes)
-- subconsultaban miembros directamente sobre si misma, lo que dispara
-- "infinite recursion detected in policy for relation miembros" en cuanto
-- se evalua un UPDATE sobre miembros. Igual que clinicas_del_usuario(),
-- se resuelve con una funcion security definer (bypassa RLS internamente
-- por ser dueña postgres) en vez de una subconsulta inline.

create or replace function public.clinicas_admin_de_usuario()
returns setof uuid
language sql
security definer
stable
set search_path = public
as $$
  select clinica_id
  from miembros
  where user_id = auth.uid()
    and activo = true
    and rol = 'admin';
$$;

grant execute on function public.clinicas_admin_de_usuario() to authenticated;

drop policy if exists "clinicas: admin actualiza su clinica" on clinicas;
create policy "clinicas: admin actualiza su clinica"
  on clinicas for update
  using (id in (select clinicas_admin_de_usuario()))
  with check (id in (select clinicas_admin_de_usuario()));

drop policy if exists "miembros: admin gestiona miembros de su clinica" on miembros;
create policy "miembros: admin gestiona miembros de su clinica"
  on miembros for update
  using (clinica_id in (select clinicas_admin_de_usuario()))
  with check (clinica_id in (select clinicas_admin_de_usuario()));

drop policy if exists "sedes: admin gestiona sedes de su clinica" on sedes;
create policy "sedes: admin gestiona sedes de su clinica"
  on sedes for all
  using (clinica_id in (select clinicas_admin_de_usuario()))
  with check (clinica_id in (select clinicas_admin_de_usuario()));
