-- F8.2: datos de ajustes de clinica (membrete, horarios, servicios, logo).
-- No hace falta ninguna policy nueva: "clinicas: admin actualiza su
-- clinica" (F0.3) ya cubre cualquier columna de la tabla.

alter table clinicas
  rename column logo_url to logo_path;

comment on column clinicas.logo_path is
  'Ruta dentro del bucket privado clinica-media (no una URL publica); se firma al mostrarla, igual que imagenes/recetas.';

alter table clinicas
  add column if not exists direccion text,
  add column if not exists telefono text,
  add column if not exists horario_atencion text,
  add column if not exists servicios text[] not null default '{}';
