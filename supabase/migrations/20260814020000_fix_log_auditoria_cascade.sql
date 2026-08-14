-- Fix: borrar una clinica (usado por scripts de limpieza en tests y en
-- pnpm seed:demo, nunca desde la app) siempre fallaba.
--
-- log_auditoria() corre en cada tabla clinica (pacientes, tratamientos,
-- atenciones, citas, recetas, imagenes), todas con FK a clinicas "on
-- delete cascade". Al borrar una fila de clinicas, Postgres cascadea el
-- delete a esas tablas, lo que dispara sus triggers AFTER DELETE, que a
-- su vez intentan INSERT en auditoria con el clinica_id de la fila
-- borrada. Como el chequeo de FK no es diferido, para ese momento la
-- fila de clinicas ya no existe -> "insert on auditoria violates foreign
-- key constraint auditoria_clinica_id_fkey", con error 23503.
--
-- No hacia falta antes porque la app nunca borra una clinica entera (no
-- existe esa feature) -- solo se noto al escribir scripts/seed-demo.ts,
-- que SI necesita limpiar una clinica de demo anterior antes de crear
-- una nueva. Probablemente tambien explica por que el afterAll de los
-- tests de RLS (`admin.from("clinicas").delete()`, sin chequear el
-- error) nunca borraba de verdad sus clinicas de prueba.
create or replace function public.log_auditoria()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from clinicas where id = coalesce(new.clinica_id, old.clinica_id)
  ) then
    -- La clinica dueña ya no existe: esta fila se está borrando en
    -- cascada junto con la clinica completa, no hace falta auditarla.
    return coalesce(new, old);
  end if;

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
