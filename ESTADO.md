# ESTADO

## Hecho
- [2026-08-12] F0.1 — Next.js 16 (App Router) + TS estricto + Tailwind v4 + shadcn/ui (manual, ver decisión abajo). Estructura `app/(auth)`, `app/(clinica)`, `app/(paciente)`, `lib/`, `components/`, `supabase/migrations/`. Scripts `dev/build/start/lint/typecheck`. Verificado: `pnpm typecheck && pnpm lint && pnpm build` en verde.
- [2026-08-12] F0.2 — Supabase local levantado (`supabase init` + `supabase start`, Docker Desktop se inició automáticamente). Clientes `lib/supabase/{client,server,admin}.ts` (browser, server con cookies, admin con service_role). `.env.example` y `.env.local` (claves demo estándar de `supabase start`). Verificado: `app/health/page.tsx` (server component) llama a `rpc('health_check')` y muestra "Conexión OK" en el navegador.
- [2026-08-12] F0.3 — Migración `20260812165520_base_clinicas_miembros.sql`: tablas `clinicas` y `miembros`, función `security definer` `clinicas_del_usuario()`, RLS + policies + `grant` a rol `authenticated`. Verificado con Vitest (`tests/rls/clinicas.test.ts`): un usuario autenticado sin fila en `miembros` obtiene `[]` al leer `clinicas` y al llamar `clinicas_del_usuario()`. `pnpm test` en verde.
- [2026-08-12] F0.4 — Sidebar + topbar (selector de clínica placeholder, toggle de tema con `next-themes`, menú de usuario) en `app/(clinica)/layout.tsx`. Componentes reutilizables `EmptyState` / `ErrorState`. Verificado en navegador: navegación, dropdown y toggle de tema (light↔dark) funcionan.

## Decisiones asumidas
- Gestor de paquetes: **pnpm** (según contrato). No estaba disponible en el sistema; se instaló global vía `npm install -g pnpm` (corepack no tiene permisos de escritura en `Program Files` en este equipo).
- **shadcn/ui instalado a mano, no vía CLI.** El CLI (`shadcn init` / `shadcn add`, probado con `pnpm dlx`, `npx` y como devDependency local) falla de forma consistente en el paso "Installing dependencies" (exit 21 silencioso, o `MODULE_NOT_FOUND` en `dist/index.js` — el paquete se instala incompleto). Es un problema del entorno Windows/Git Bash, no del proyecto. Se replicó el resultado exacto del CLI a mano: `components.json` (style `new-york`, base `neutral`), `lib/utils.ts` (helper `cn`), variables CSS en `app/globals.css` (Tailwind v4, `@theme inline`), y componentes en `components/ui/`. Dependencias instaladas manualmente según se necesitan. **A partir de ahora, cada componente nuevo de shadcn se escribe a mano copiando el código fuente estándar** (no reintentar el CLI salvo que algo cambie en el entorno).
- Estilo shadcn: `new-york`, color base `neutral`.
- CLI de Supabase instalada vía `npm install -g supabase` (el binario standalone recomendado por Supabase no se probó; npm funcionó sin problemas).
- Testing de políticas RLS: Vitest contra la instancia local real (no mocks) usando `@supabase/supabase-js` directo con `service_role` para crear/borrar usuarios de prueba y `anon` + `signInWithPassword` para probar como el usuario real. Patrón a reutilizar en F1–F7 para tests de policies.
- Postgres exige `GRANT` de tabla además de las policies de RLS — la migración base otorga `select, insert, update` sobre `clinicas`/`miembros` al rol `authenticated` (sin esto, RLS igual bloquea con "permission denied" en vez de aplicar la policy).

## Bloqueos activos (ver BLOQUEOS.md)
- Ninguno. Docker Desktop se inició automáticamente y Supabase local quedó operativo.

## Resumen cada 5 tareas
- Tras F0.4: cimientos (Next.js, Tailwind, shadcn manual, Supabase local, RLS base con test, layout con sidebar/topbar/tema) funcionando de punta a punta contra Supabase local. Sigue F1 (identidad y tenant).

## Deuda técnica
- Ninguna todavía.
