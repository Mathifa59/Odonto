-- F1.3: en esta instancia local, `service_role` solo tenia privilegios de
-- truncate/references/trigger/maintain sobre las tablas de public (bypassa
-- RLS pero igual necesita GRANT de SQL estandar). Sin esto, cualquier uso
-- del cliente admin (lib/supabase/admin.ts) falla con "permission denied".
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all functions in schema public to service_role;

-- Mismo grant automatico para las tablas que se creen en migraciones futuras.
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant all on functions to service_role;
