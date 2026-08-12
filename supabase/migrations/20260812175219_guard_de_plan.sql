-- F1.4: guard de plan. Una clinica en trial vencido (o marcada
-- 'solo_lectura' manualmente) queda en solo lectura: las policies de
-- escritura de las tablas clinicas/miembros/sedes lo exigen desde ahora.
-- Regla para F2 en adelante: toda policy de INSERT/UPDATE/DELETE sobre
-- una tabla clinica debe agregar "and not clinica_en_solo_lectura(clinica_id)".
-- Las policies de SELECT NUNCA lo verifican (nunca se bloquea la lectura
-- de datos ya cargados).

create or replace function public.clinica_en_solo_lectura(p_clinica_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select estado = 'solo_lectura'
      or (estado = 'activa' and plan = 'trial' and trial_termina < now())
  from clinicas
  where id = p_clinica_id;
$$;

grant execute on function public.clinica_en_solo_lectura(uuid) to authenticated;

drop policy if exists "clinicas: admin actualiza su clinica" on clinicas;
create policy "clinicas: admin actualiza su clinica"
  on clinicas for update
  using (id in (select clinicas_admin_de_usuario()))
  with check (
    id in (select clinicas_admin_de_usuario())
    and not clinica_en_solo_lectura(id)
  );

drop policy if exists "miembros: admin gestiona miembros de su clinica" on miembros;
create policy "miembros: admin gestiona miembros de su clinica"
  on miembros for update
  using (clinica_id in (select clinicas_admin_de_usuario()))
  with check (
    clinica_id in (select clinicas_admin_de_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );

drop policy if exists "sedes: admin gestiona sedes de su clinica" on sedes;
create policy "sedes: admin gestiona sedes de su clinica"
  on sedes for all
  using (clinica_id in (select clinicas_admin_de_usuario()))
  with check (
    clinica_id in (select clinicas_admin_de_usuario())
    and not clinica_en_solo_lectura(clinica_id)
  );
