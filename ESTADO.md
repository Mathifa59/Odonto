# ESTADO

## Hecho
- [2026-08-12] F0.1 — Next.js 16 (App Router) + TS estricto + Tailwind v4 + shadcn/ui (manual, ver decisión abajo). Estructura `app/(auth)`, `app/(clinica)`, `app/(paciente)`, `lib/`, `components/`, `supabase/migrations/`. Scripts `dev/build/start/lint/typecheck`. Verificado: `pnpm typecheck && pnpm lint && pnpm build` en verde.

## Decisiones asumidas
- Gestor de paquetes: **pnpm** (según contrato). No estaba disponible en el sistema; se instaló global vía `npm install -g pnpm` (corepack no tiene permisos de escritura en `Program Files` en este equipo).
- **shadcn/ui instalado a mano, no vía CLI.** El CLI (`shadcn init` / `shadcn add`, probado con `pnpm dlx`, `npx` y como devDependency local) falla de forma consistente en el paso "Installing dependencies" (exit 21 silencioso, o `MODULE_NOT_FOUND` en `dist/index.js` — el paquete se instala incompleto). Es un problema del entorno Windows/Git Bash, no del proyecto. Se replicó el resultado exacto del CLI a mano: `components.json` (style `new-york`, base `neutral`), `lib/utils.ts` (helper `cn`), variables CSS en `app/globals.css` (Tailwind v4, `@theme inline`), y `components/ui/button.tsx` como componente de prueba. Dependencias instaladas manualmente: `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`, `tw-animate-css`, `@radix-ui/react-slot`. **A partir de ahora, cada componente nuevo de shadcn se escribe a mano copiando el código fuente estándar** (no reintentar el CLI salvo que algo cambie en el entorno).
- Estilo shadcn: `new-york`, color base `neutral`.

## Bloqueos activos (ver BLOQUEOS.md)
- Docker Desktop no está corriendo (`docker info` falla: "cannot connect to the Docker API"). `supabase start` (F0.2) requiere Docker activo. No se puede iniciar Supabase local hasta que el usuario arranque Docker Desktop.

## Resumen cada 5 tareas
- (pendiente, aún no se completan 5 tareas)

## Deuda técnica
- Ninguna todavía.
