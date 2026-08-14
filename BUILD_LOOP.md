# BUILD_LOOP.md — Sistema de gestión para clínicas odontológicas (DevHorses)

> Este archivo es el **contrato de trabajo** entre Mathias y Claude Code.
> Claude Code lo lee al inicio de cada iteración, ejecuta **una sola tarea**, la verifica, la marca y actualiza `ESTADO.md`.

---

## 0. Cómo se ejecuta (modo autónomo, sin detenerse)

**Prompt único de arranque:**

```
Lee BUILD_LOOP.md y ESTADO.md.

Trabaja de corrido: toma la primera tarea pendiente, impleméntala, verifícala,
marca la casilla, anota el avance en ESTADO.md, haz commit, y CONTINÚA
INMEDIATAMENTE con la siguiente tarea. No me pidas permiso ni confirmación
entre tareas. No me preguntes "¿sigo?".

Todo se construye contra Supabase LOCAL (supabase start). No necesitas
credenciales mías hasta la fase F9.

Si una decisión menor no está definida, elige la opción más simple y estándar,
anótala en ESTADO.md bajo "Decisiones asumidas" y sigue.

Detente ÚNICAMENTE cuando se cumpla una de las condiciones de parada del §0.2.
Al detenerte, dame: qué quedó hecho, qué quedó bloqueado y exactamente qué
necesitas de mí para continuar.
```

### 0.1 Reglas de autonomía

- **Commit por tarea.** Cada commit es un punto de retorno; sin eso, un error en la tarea 30 se lleva el trabajo de las 29 anteriores.
- **Si la verificación falla: máximo 3 intentos.** Al tercero, marcar la tarea como `[!] BLOQUEADA`, anotarla en `BLOQUEOS.md` con el error exacto, y **saltar a la siguiente tarea que no dependa de ella**. Nunca quedarse dando vueltas sobre el mismo error.
- **Decisiones menores** (nombre de un componente, librería de calendario, formato de un listado): elegir la más simple, anotar en `ESTADO.md`, seguir.
- **Decisiones mayores** (precios, textos legales, alcance nuevo, cambio de stack): anotar en `BLOQUEOS.md` y **seguir con el resto**; no detener el loop por esto.
- **Contexto:** cada 5 tareas, escribir un resumen corto en `ESTADO.md`. Después de cualquier compactación de contexto, **releer BUILD_LOOP.md y ESTADO.md antes de continuar**.
- **Prohibido reducir el alcance para "terminar antes"**: no borrar tareas, no marcar como hecha una tarea a medias, no reemplazar una implementación real por un mock.
- Sigue vigente todo lo del §0.3: migraciones obligatorias, nada de `db reset` en remoto, `pnpm typecheck && pnpm lint && pnpm build` en verde antes de marcar cualquier casilla.

### 0.2 Condiciones de parada (las únicas)

1. **Llegar a F9** → parada obligatoria: ahí recién se necesita el proyecto Supabase real, el dominio y las variables de entorno.
2. Tres tareas bloqueadas consecutivas.
3. Algo exige credenciales, pagos o accesos externos que no están en el repo.
4. Detectar que una tarea implicaría exponer datos de pacientes sin RLS: **parar y avisar**, no improvisar.
5. Terminar F8.4.

### 0.3 Reglas duras (no negociables)

- **Nada de cambios de esquema fuera de una migración** en `supabase/migrations/`. Prohibido tocar tablas desde el dashboard.
- **Prohibido** `supabase db reset` o `drop` sobre un proyecto que no sea el local.
- No instalar dependencias nuevas sin justificarlo en `ESTADO.md`.
- Cada tarea termina con `pnpm typecheck && pnpm lint && pnpm build` en verde. Si no compila, la tarea **no está hecha**.
- Si una tarea resulta más grande de lo previsto, **divídela dentro de BUILD_LOOP.md** y ejecútala por partes; no la marques completa hasta terminar todas.

### 0.4 Antes de lanzarlo

```bash
git init && git add -A && git commit -m "inicio"   # punto de retorno
supabase start                                     # Docker corriendo
claude                                             # en la carpeta del proyecto
```

Correrlo en una **carpeta dedicada solo a este proyecto**. Si se corta la sesión o se llena el contexto, se reanuda con el mismo prompt de arranque: el estado está en `ESTADO.md` y en el historial de commits, no en la conversación.

---

## 1. Producto en una frase

Plataforma multi-clínica donde el equipo odontológico registra pacientes, adjunta radiografías y fotos, lleva el plan de tratamiento sesión por sesión, agenda citas y emite recetas — y donde **el paciente entra con su propio usuario y ve su caso completo**.

**Prioridad comercial:** existe una venta con prueba gratuita de 14 días. El sistema debe permitir que un vendedor, en una reunión de 20 minutos, **cree la clínica, invite usuarios y cargue 5-10 pacientes reales**. Todo lo que no sirva para eso va después.

---

## 2. Stack fijo (no cambiar sin acuerdo)

| Capa | Elección |
|---|---|
| Framework | Next.js (App Router) + React + TypeScript estricto |
| UI | Tailwind + shadcn/ui, `lucide-react` |
| Backend | Supabase: Postgres + Auth + RLS + Storage + Realtime |
| Formularios | react-hook-form + zod (schemas compartidos cliente/servidor) |
| Fechas | date-fns, zona horaria `America/Lima` |
| Deploy | Vercel (app) + Supabase (datos) |
| Testing | Vitest (lógica y policies) + Playwright (2-3 flujos críticos) |

**Convenciones:**
- Tablas y columnas en **español, snake_case, plural** (`pacientes`, `fecha_nacimiento`). Código en inglés donde sea idiomático.
- Todo acceso a datos pasa por **Server Actions o Route Handlers**; el cliente nunca usa la service_role key.
- IDs `uuid` con `gen_random_uuid()`. Timestamps `timestamptz`.
- Borrado **lógico** (`eliminado_en`) en todo lo clínico. Nunca `DELETE` físico de datos de pacientes.

**Arquitectura y buenas prácticas (pedido explícito de Mathias, 2026-08-12):**
- Separación de responsabilidades por capa, coherente con lo ya construido en F0-F2:
  - `lib/validations/*`: schemas zod (dominio/reglas de forma), compartidos cliente/servidor.
  - `lib/supabase/*`: acceso a datos (browser/server/admin), nunca lógica de negocio.
  - `lib/clinica/*` (y equivalentes futuros como `lib/pacientes/*` si crece): lógica de dominio reutilizable (ej. `getMiembroActual()`, `esSoloLectura()`), no atada a una request de Next.
  - `app/**/actions.ts`: casos de uso — orquestan validación + acceso a datos; sin lógica de UI.
  - `components/`: solo presentación; sin queries directas a Supabase.
- No repetir el patrón "resolver miembro actual" a mano: usar `getMiembroActual()` en todo código nuevo.
- La lógica de negocio importante (guard de plan, permisos de admin) vive en la base de datos vía RLS/funciones `security definer`, no solo en TypeScript — el cliente nunca es la única línea de defensa.
- Nombres de funciones/variables que reflejen intención de negocio (español, como el resto del dominio), no nombres técnicos genéricos.
- Evitar duplicación: si una tercera feature necesita el mismo patrón, extraerlo a `lib/` en ese momento (no antes, no "por si acaso").
- Mantener esto simple: no introducir capas de abstracción extra (repos genéricos, DI containers, etc.) que no aporten valor real en un proyecto de este tamaño — clean architecture aquí significa límites claros entre capas, no arquitectura hexagonal completa.

---

## 3. Modelo de datos (referencia — no crear todo de golpe)

```
clinicas          id, nombre, ruc, slug, logo_url, plan, estado, trial_inicia, trial_termina, creada_en
sedes             id, clinica_id, nombre, direccion, telefono
miembros          id, clinica_id, user_id, rol(admin|odontologo|recepcion), activo, nombre, email
pacientes         id, clinica_id, user_id(null), doc_tipo, doc_numero, nombres, apellidos,
                  fecha_nacimiento, sexo, telefono, email, direccion, alergias, antecedentes,
                  notas_internas, creado_por, eliminado_en
tratamientos      id, clinica_id, paciente_id, titulo, descripcion, pieza_dental,
                  estado(propuesto|en_curso|finalizado|cancelado), costo_estimado,
                  odontologo_id, inicio, fin
atenciones        id, clinica_id, paciente_id, tratamiento_id(null), cita_id(null), odontologo_id,
                  fecha, motivo, diagnostico, procedimiento, indicaciones,
                  notas_internas, visible_paciente(bool)
imagenes          id, clinica_id, paciente_id, atencion_id(null), tipo(radiografia|foto|documento),
                  storage_path, nombre, descripcion, visible_paciente, subida_por, creada_en
recetas           id, clinica_id, paciente_id, atencion_id, odontologo_id, fecha, indicaciones, pdf_path
receta_items      id, receta_id, medicamento, presentacion, dosis, frecuencia, duracion
citas             id, clinica_id, sede_id, paciente_id, odontologo_id, inicio, fin,
                  estado(agendada|confirmada|atendida|no_asistio|cancelada), motivo, notas
consentimientos   id, clinica_id, paciente_id, tipo, aceptado_en, ip, documento_path
auditoria         id, clinica_id, user_id, tabla, registro_id, accion, datos_antes, datos_despues, creada_en
```

**Regla de oro del multi-tenant:** *toda* tabla clínica lleva `clinica_id` y *toda* consulta la filtra vía RLS. Nunca confiar en el filtro del cliente.

---

## 4. Seguridad (esto no es opcional: son datos de salud)

- RLS **activada en todas las tablas** desde la primera migración, no al final.
- Función `security definer` `clinicas_del_usuario()` que devuelve los `clinica_id` del usuario autenticado. Las policies la usan para evitar recursión.
- El paciente (`pacientes.user_id = auth.uid()`) solo lee: sus propios `pacientes`, `citas`, `tratamientos`, `recetas`, y las `atenciones`/`imagenes` con `visible_paciente = true`. **Nunca** `notas_internas` ni `auditoria`.
- Storage: bucket **privado** `clinica-media`, ruta `clinica_id/paciente_id/archivo`. Acceso solo por **signed URL** de corta duración generada en el servidor. Policies de storage espejo de las de tabla.
- `auditoria` se escribe por trigger en pacientes, atenciones, recetas e imagenes.
- Ningún dato clínico en logs, ni en URLs, ni en el `title` de la página.

---

## 5. Fases y tareas

> Marcar `[x]` solo cuando las verificaciones pasen.

### F0 — Cimientos
- [x] **F0.1** Inicializar Next.js + TS estricto + Tailwind + shadcn/ui. Estructura `app/(auth)`, `app/(clinica)`, `app/(paciente)`, `lib/`, `components/`, `supabase/`. Scripts `dev/build/typecheck/lint`. **Verificar:** `pnpm build` en verde.
- [x] **F0.2** Conectar Supabase local (`supabase init`, `supabase start`), clientes `lib/supabase/{client,server,admin}.ts`, `.env.example`. **Verificar:** una page server-side lee `select 1`.
- [x] **F0.3** Migración base: extensiones, `clinicas`, `miembros`, función `clinicas_del_usuario()`, RLS activada en ambas. **Verificar:** test que un usuario sin membresía no ve ninguna clínica.
- [x] **F0.4** Layout base: sidebar, topbar con selector de clínica, tema, estados vacíos y de error reutilizables.

### F1 — Identidad y tenant
- [x] **F1.1** Auth con Supabase (email + password y magic link). Páginas login, registro, recuperar clave. Middleware que protege `(clinica)` y `(paciente)`.
- [x] **F1.2** Onboarding: crear clínica (nombre, RUC, sede principal), asigna al creador como `admin` y setea `trial_inicia`/`trial_termina` = +14 días.
- [x] **F1.3** Invitación de miembros por email con rol. Pantalla de gestión de equipo (activar/desactivar).
- [x] **F1.4** Guard de plan: banner con días restantes de prueba; al vencer, la clínica pasa a **solo lectura** (nunca se bloquea el acceso a los datos ya cargados).

### F2 — Pacientes (el corazón)
- [x] **F2.1** Migración `pacientes` + RLS + índices (`clinica_id`, `doc_numero`, búsqueda por nombre con `pg_trgm`).
- [x] **F2.2** Listado con búsqueda, filtros y paginación server-side.
- [x] **F2.3** Alta de paciente en **un solo formulario corto** (documento, nombres, teléfono; el resto opcional). Objetivo: registrar un paciente en menos de 30 segundos durante la demo.
- [x] **F2.4** Ficha del paciente: cabecera con datos y alertas de alergias + pestañas (Resumen · Atenciones · Imágenes · Tratamientos · Citas · Recetas).
- [x] **F2.5** Edición, borrado lógico y trigger de auditoría.

### F3 — Imágenes y archivos
- [x] **F3.1** Bucket privado + policies de storage.
- [x] **F3.2** Subida múltiple con drag & drop, compresión de fotos en cliente, tipo (radiografía/foto/documento) y toggle `visible_paciente`.
- [x] **F3.3** Galería por paciente con visor a pantalla completa y comparación antes/después.
- [x] **F3.4** Descarga vía signed URL con expiración corta. **Verificar:** una URL de la clínica A no abre un archivo de la clínica B.

### F4 — Atenciones y tratamientos
- [x] **F4.1** Migración `tratamientos` + `atenciones` + RLS.
- [x] **F4.2** Registrar atención desde la ficha: motivo, diagnóstico, procedimiento, indicaciones, notas internas, adjuntar imágenes en el mismo formulario.
- [x] **F4.3** Plan de tratamiento: crear, asociar atenciones, avanzar estado y mostrar progreso (`3 de 6 sesiones`).
- [x] **F4.4** Línea de tiempo del caso, ordenada por fecha, con filtro por pieza dental.

### F5 — Agenda
- [x] **F5.1** Migración `citas` + `sedes` + restricción de solapamiento por odontólogo.
- [x] **F5.2** Vista de agenda día/semana por odontólogo, crear/mover/cancelar cita.
- [x] **F5.3** Estados de cita y conversión de cita → atención en un clic.
- [x] **F5.4** Realtime: la agenda se actualiza sin recargar cuando recepción agenda algo.

### F6 — Recetas
- [x] **F6.1** Migración `recetas` + `receta_items`.
- [x] **F6.2** Emisión de receta desde una atención, con medicamentos frecuentes guardados por clínica.
- [x] **F6.3** Generación de PDF con membrete de la clínica y datos del odontólogo; se guarda en storage y queda visible para el paciente.

### F7 — Portal del paciente
- [x] **F7.1** Vincular paciente ↔ usuario: la clínica envía invitación al email/teléfono del paciente; al aceptar se setea `pacientes.user_id`.
- [x] **F7.2** Layout `(paciente)` separado, mobile-first.
- [x] **F7.3** Vistas: mi tratamiento (progreso), mis próximas citas, mis atenciones (solo `visible_paciente`), mis imágenes, mis recetas descargables.
- [x] **F7.4** **Test de fuga de datos**: un paciente autenticado no puede leer notas internas, ni datos de otro paciente, ni de otra clínica. Cubrir con tests de policies. Esta tarea **no se marca sin tests pasando**.

### F8 — Panel y cierre
- [x] **F8.1** Dashboard de clínica: citas de hoy, pacientes nuevos del mes, tratamientos en curso, inasistencias.
- [x] **F8.2** Ajustes de clínica: logo, datos de membrete, horarios, servicios frecuentes.
- [x] **F8.3** Exportación de datos de la clínica (CSV + archivos) — necesaria para cumplir la promesa comercial de "los datos son suyos".
- [x] **F8.4** Seed de demo (`pnpm seed:demo`): una clínica ficticia con 8 pacientes, atenciones, imágenes y citas, para la reunión de venta.

### F9 — Producción ⛔ PARADA OBLIGATORIA: detenerse aquí y avisar a Mathias

> Todo lo anterior corre contra Supabase local. De aquí en adelante se necesitan credenciales y decisiones humanas.

- [ ] **F9.0** Al llegar aquí: **detenerse**. Entregar un resumen con (a) qué quedó funcionando, (b) contenido de `BLOQUEOS.md`, (c) lista exacta de variables de entorno que faltan, (d) comando para aplicar las migraciones al proyecto remoto.
- [ ] **F9.1** Proyecto Supabase de producción + migraciones aplicadas + backups activados.
- [ ] **F9.2** Deploy en Vercel, variables de entorno, dominio.
- [ ] **F9.3** Manejo de errores: página de error, logging sin datos clínicos, `error boundary` por ruta.
- [ ] **F9.4** Checklist manual de seguridad antes del primer cliente real (ver §6).

### F10 — Después de vender (no antes)
- [ ] Odontograma interactivo por pieza dental
- [ ] Recordatorio de citas por WhatsApp
- [ ] Pagos y estado de cuenta del paciente
- [ ] Multi-sede real y reportes
- [ ] Consentimientos informados firmados en línea

---

## 6. Checklist manual antes del primer cliente real

No lo hace el loop: lo revisas tú.

- [ ] Intentar leer datos de otra clínica con un token válido → debe fallar.
- [ ] Intentar abrir una imagen con la ruta directa de storage → debe fallar.
- [ ] Revisar cada policy de RLS una por una, leyéndola.
- [ ] Confirmar que la service_role key no está en ningún bundle del cliente.
- [ ] Backups automáticos verificados con una restauración de prueba.
- [ ] Definir por escrito qué pasa con los datos del paciente si la clínica no continúa tras los 14 días.
- [ ] Revisar obligaciones de la Ley 29733 (datos personales, Perú): los datos de salud son **datos sensibles** y exigen consentimiento expreso y medidas de seguridad específicas. Consultar con alguien de derecho antes de operar con pacientes reales.

---

## 7. Archivos de estado (crear en la primera iteración)

`ESTADO.md`:

```markdown
# ESTADO

## Hecho
- [fecha] F0.1 — Next.js + Tailwind + shadcn. Archivos: ... 

## Decisiones asumidas
- Gestor de paquetes: pnpm
- Librería de calendario: ...

## Resumen cada 5 tareas
- Tras F1.4: auth y onboarding funcionando contra Supabase local.

## Deuda técnica
- ...
```

`BLOQUEOS.md`:

```markdown
# BLOQUEOS

## Necesito una decisión de Mathias
- Precio de los planes (usado en el guard de plan): PENDIENTE

## Tareas bloqueadas
- [F3.4] Error exacto: ... | Intentos: 3 | Qué haría falta: ...
```
