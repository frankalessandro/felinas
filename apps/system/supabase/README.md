# Base de datos (Supabase) — Felinas System

Postgres de Supabase: Auth (Google), RLS en todas las tablas, lógica de negocio en RPCs y un bucket de Storage. Zona horaria de negocio `America/Bogota`; todos los timestamps son `timestamptz` (UTC).

| Qué | Dónde |
|---|---|
| Migraciones (única fuente del esquema) | `migrations/` |
| Catálogo base reproducible | `seed.sql` |
| Tests de reglas y permisos | `tests/` (`pnpm db:test`) |
| Config de la CLI (instalada en la máquina) | `config.toml` |
| Tipos para el frontend | `src/types/database.ts` (`pnpm db:types`) |
| Base local + usuarios de prueba | `docker/` (ver `docker/README.md`) |

## Entornos

| Entorno | Base | Cómo le llegan las migraciones |
|---|---|---|
| **Producción** | Proyecto de Supabase (URL en `.env`, nunca en el repo) | `pnpm db:push` (CLI enlazada) |
| **Desarrollo** | Postgres + PostgREST de `docker/compose.yml` (`localhost:54329`) | Al crear el volumen (`pnpm db:reset`) |
| **Tests / CI** | Postgres desechable de `docker/compose.test.yml` | Cada `pnpm db:test`, desde cero |

No se usa `supabase start`: el entorno local es el de `docker/`, sin Auth (la app firma el JWT; ver `docker/README.md`).

## Cambiar la base: paso a paso

1. **Migración nueva:** `supabase migration new <nombre_en_ingles>` (crea `migrations/<timestamp>_<nombre>.sql`).
2. **Aplicarla en local:** `pnpm db:reset` (recrea la base de dev con todas las migraciones y el seed).
3. **Test:** cada regla, RLS o RPC nueva lleva su test en `tests/`. `pnpm db:test` debe pasar.
4. **Tipos:** `pnpm db:types` (los genera desde la base local) y revisar `pnpm typecheck`.
5. **Commit** de la migración, el test y los tipos juntos.
6. **Producción:** `pnpm db:status` muestra qué falta; `pnpm db:push` lo aplica. Siempre **antes** de desplegar el frontend que la usa.

### Primera vez con la CLI (una sola vez por máquina)

La CLI se instala en la máquina, no en el repo: su binario pesa ~70 MB y no tiene sentido bajarlo en cada `pnpm install`. En Windows: `scoop bucket add supabase https://github.com/supabase/scoop-bucket.git && scoop install supabase` (o el `.exe` de github.com/supabase/cli/releases en el PATH). En macOS: `brew install supabase/tap/supabase`. Comprueba con `supabase --version`.

```
supabase login
supabase link --project-ref <ref>      # el ref es el subdominio de VITE_SUPABASE_URL
pnpm db:status
```

Hasta el 2026-12-15 las migraciones se aplicaban a mano (SQL Editor), así que la columna *Remote* de `db:status` puede salir vacía aunque producción ya las tenga. **No corras `db:push` en ese estado**: intentaría aplicar todo desde cero (y la `...0007` borra datos). Primero marca como aplicadas las que producción ya tiene (las 20 hasta `20260929000013`):

```
supabase migration repair --status applied 20260928000001 20260928000002 20260928000003 20260928000004 20260928000005 20260928000006 20260928000007 20260929000001 20260929000002 20260929000003 20260929000004 20260929000005 20260929000006 20260929000007 20260929000008 20260929000009 20260929000010 20260929000011 20260929000012 20260929000013
pnpm db:status   # ahora solo deben faltar las de 20261119
pnpm db:push
```

Si `db:status` muestra versiones remotas que no existen en `migrations/` (por ejemplo, si alguna se aplicó con otra herramienta que pone su propio timestamp), no las repares a ciegas: compara contenido primero.

## Convenciones

- **Migración aplicada en producción = inmutable.** Un error se corrige con una migración nueva, nunca editando la vieja.
- **Migraciones = esquema y reglas** (tablas, RLS, RPCs, triggers, cron). **Datos:** el catálogo base va en `seed.sql` (idempotente); lo operativo (horarios de cada mes, eventos, alumnas, pagos) se crea desde la app. Las `...0007`–`...0011` de septiembre mezclan datos; quedan como historia, no como ejemplo.
- Funciones de API: `security definer`, `search_path = ''`, `execute` solo para `authenticated`. Errores con `raise exception '<mensaje en español>' using hint = '<CODIGO>'`; el frontend traduce por `hint`.
- Helpers internos con prefijo `_` y sin `execute` para la API.
- Validaciones críticas en la base (cupos, saldo, roles), nunca solo en el cliente.
- Borrado lógico (`deleted_at` o `active`) en todo lo que tenga historial.

## Historial de migraciones

| Migración | Contenido | Estado |
|---|---|---|
| `20260928000001_enums_and_tables` | enums, tablas base, índices y FK | vigente |
| `20260928000002_helpers_and_triggers` | helpers de rol, alta de usuario, protección de perfil, contadores de sesión | ampliada por `20260929000002` y `20261119000001` |
| `20260928000003_rls_policies` | RLS en todas las tablas | vigente (profiles: ver `20261119000001`) |
| `20260928000004_rpcs` | RPCs de reservas, asistencia, sesiones, aprobación + `pg_cron` de vencimiento | ampliadas por `20260929000004` y `20261119000001` |
| `20260928000005_views_and_reports` | `student_plan_summary`, reportes admin | vigente |
| `20260928000006_bogota_date_defaults` | defaults de fecha con la fecha de Bogotá | vigente |
| `20260928000007_save_plan_and_unique_teachers` | `save_plan` transaccional, profes únicos | ampliada por `20260929000004` |
| `20260929000001_categories_plans_payments_schema` | categorías, cupos por categoría, `plans.validity`, congelación, pagos, onboarding | vigente (`is_developer` → `is_super` en `20261119000001`) |
| `20260929000002_developer_and_profile_protection` | protección de perfil ampliada, `_month_start/_month_end` | rol desarrollador **reemplazado** por `20261119000001` |
| `20260929000003_rls_storage_views` | RLS de tablas nuevas, bucket `payment-receipts`, `student_plan_balances` | vigente |
| `20260929000004_plan_logic_rpcs` | cupos por categoría, mes calendario, renovar, congelar, `generate_month_sessions` | vigente |
| `20260929000005_payments_and_onboarding_rpcs` | pagos, `set_plan_price`, `complete_onboarding`, `update_my_profile` | vigente |
| `20260929000006_admin_analytics` | RPCs de analítica admin | vigente |
| `20260929000007_real_catalog_seed` | **datos**: quita la demo y carga el catálogo real | histórica (el catálogo vive en `seed.sql`) |
| `20260929000008_events_and_october_calendar` | tabla `academy_events` + **datos**: horarios de octubre | tabla vigente (sin pantalla aún); datos históricos |
| `20260929000009_october_fix_first_thursday` | **datos**: corrige el 1 de octubre | histórica |
| `20260929000010_single_admin_oficial_felinas` | **datos**: único admin = cuenta oficial | **reemplazada** por `...0011` y `20261119000001` |
| `20260929000011_restore_developer_super_admin` | **datos**: desarrollador vuelve a super admin | **reemplazada** por `20261119000001` |
| `20260929000012_month_birthdays` | `admin_month_birthdays` (reemplaza `admin_upcoming_birthdays`) | vigente |
| `20260929000013_min_bookings` | mínimo de reservas por horario y sesión | vigente |
| `20261119000001_super_admin_and_role_guards` | super admin / admin, guardas de rol, solo alumnas reservan, `student_contacts` para el profe | vigente — **pendiente en producción** |
| `20261119000002_audit_log` | `audit_log` escrito por triggers | vigente — **pendiente en producción** |

## Modelo de datos

- **Cuentas:** `profiles` (1:1 con `auth.users`; `role` `admin|teacher|student`, `status`, `is_super`, onboarding y consentimientos), `super_admin_emails` (solo postgres), `student_admin_notes` (notas internas, solo admin).
- **Catálogo:** `class_categories`, `class_types`, `rooms`, `teachers` (ficha; `profile_id` la vincula a una cuenta), `plans`, `plan_class_types`, `plan_category_quotas`.
- **Agenda:** `class_schedules` (plantilla recurrente, `min_bookings`) → `class_sessions` (instancia concreta; `booked_count`/`waitlist_count` por trigger), `academy_events`.
- **Alumnas:** `student_plans` (instancia de plan por mes, precio, congelación), `student_plan_freezes`, `bookings`, `attendance`, `payments`, `progress_notes`, `notifications`.
- **Auditoría:** `audit_log`.
- **Vistas** (`security_invoker`): `student_plan_summary` (restantes, vencimiento, `is_expiring`), `student_plan_balances` (valor − pagos no anulados).

## Roles y seguridad

- **Super admin** (`is_super`): la cuenta oficial de la academia, que sale de `super_admin_emails` al registrarse. Solo ella da o quita el rol admin y modifica a otros admins.
- **Admin:** opera todo, pero no asigna admins (`ONLY_SUPER_GRANTS_ADMIN`) ni toca a otros admins (`ONLY_SUPER_MANAGES_ADMINS`).
- **Profe:** ve sus sesiones y, de quienes reservaron, solo nombre, celular y foto vía `student_contacts(uuid[])`. No lee la fila de `profiles` ajena.
- **Alumna:** solo lo suyo. Reserva y cancela por RPC; no escribe `bookings` ni `attendance` directo.
- **Alta:** el trigger de `auth.users` crea el perfil como `student / pending` (o super admin si el correo está en `super_admin_emails`). La admin aprueba con `approve_user`.
- **Protección de perfil** (`protect_profile_fields`, `protect_profile_insert`): nadie cambia su propio rol o estado (`CANNOT_CHANGE_SELF`), y un no-admin no toca `role/status/email/deleted_at` (`FORBIDDEN_PROFILE_FIELDS`). Los campos de onboarding solo cambian por `complete_onboarding` / `update_my_profile`.
- **Auditoría:** triggers en `profiles`, `payments`, `student_plans` y `class_sessions` escriben `audit_log` (`actor_id = auth.uid()`, nulo = interno). Solo admins leen; nadie escribe ni borra desde la API.

## RPCs

Todas `security definer`, `search_path=''`, solo `authenticated`. Errores comunes: `NOT_AUTHENTICATED`, `FORBIDDEN`.

| RPC | Quién | Qué hace / valida | Hints |
|---|---|---|---|
| `book_session(p_session_id)` | alumna activa | sesión grupal programada y sin empezar; plan válido para ese tipo (vigente, no congelado, cupo total y por categoría). Bloquea la sesión `FOR UPDATE`: `booked` si hay cupo, si no `waitlist` | `NOT_ACTIVE_STUDENT`, `SESSION_NOT_FOUND`, `SESSION_CANCELLED`, `SESSION_PRIVATE`, `SESSION_STARTED`, `ALREADY_BOOKED`, `NO_ACTIVE_PLAN`, `CLASS_TYPE_NOT_COVERED`, `PLAN_LIMIT_REACHED`, `PLAN_FROZEN`, `CATEGORY_QUOTA_REACHED` |
| `cancel_booking(p_booking_id)` | dueña (antes del inicio) o admin | si era `booked`, sube a la primera de la lista de espera con plan válido y la notifica. Admin: devuelve la clase si ya estaba consumida | `BOOKING_NOT_FOUND`, `ALREADY_CANCELLED`, `SESSION_STARTED` |
| `admin_add_student_to_session(p_session_id, p_student_id, p_student_plan_id?, p_force?)` | admin | agrega aunque supere el cupo; `p_force` salta congelación y cupos por categoría | `STUDENT_NOT_ACTIVE`, `SESSION_NOT_FOUND`, `SESSION_CANCELLED`, `PLAN_NOT_FOUND`, `PLAN_CANCELLED`, `PLAN_EXPIRED`, `ALREADY_BOOKED`, `PLAN_FROZEN`, `CATEGORY_QUOTA_REACHED` |
| `mark_attendance(p_booking_id, p_status)` | admin | `present` consume 1 clase; salir de `present` la devuelve. Idempotente | `BOOKING_NOT_FOUND`, `BOOKING_NOT_BOOKED`, `SESSION_CANCELLED`, `PLAN_CANCELLED`, `PLAN_EXPIRED`, `PLAN_EXHAUSTED` |
| `cancel_session(p_session_id, p_reason)` | admin | cancela reservas y lista de espera sin consumo y avisa a las alumnas | `REASON_REQUIRED`, `SESSION_NOT_FOUND`, `ALREADY_CANCELLED` |
| `generate_sessions(p_from, p_weeks?)` / `generate_month_sessions(p_month)` | admin | crea sesiones desde horarios activos; idempotente; devuelve cuántas creó | `INVALID_WEEKS`, `INVALID_MONTH` |
| `approve_user(p_profile_id, p_role, p_teacher_id?)` | admin | activa la cuenta con su rol; `teacher` vincula la ficha | `PROFILE_NOT_FOUND`, `CANNOT_DEMOTE_SELF`, `ONLY_SUPER_GRANTS_ADMIN`, `ONLY_SUPER_MANAGES_ADMINS`, `TEACHER_REQUIRED`, `TEACHER_NOT_FOUND`, `TEACHER_ALREADY_LINKED` |
| `student_contacts(p_ids uuid[])` | autenticado | nombre, celular y foto: la propia, admin todas, profe solo de quienes reservaron sus clases | — |
| `assign_plan(p_student_id, p_plan_id, p_starts_on?, p_notes?, p_month?, p_price?)` | admin | plan por mes calendario (vence fin de mes); mes actual empieza hoy, futuro el día 1 | `STUDENT_NOT_FOUND`, `PLAN_NOT_FOUND`, `INVALID_MONTH`, `INVALID_PRICE` |
| `renew_plan(p_student_plan_id, p_price?)` / `renew_plans_bulk(p_ids, p_month)` | admin | mismo plan para el mes siguiente; el masivo omite los ya renovados | `STUDENT_PLAN_NOT_FOUND`, `PLAN_NOT_RENEWABLE`, `ALREADY_RENEWED`, `INVALID_MONTH` |
| `freeze_plan(p_student_plan_id, p_reason?)` / `unfreeze_plan(p_student_plan_id)` | admin | congelado no reserva; al descongelar se corre el vencimiento | `STUDENT_PLAN_NOT_FOUND`, `PLAN_EXPIRED`, `ALREADY_FROZEN`, `NOT_FROZEN` |
| `set_plan_price(p_student_plan_id, p_price, p_discount_note?)` | admin | null o 0 = gratis | `INVALID_PRICE`, `STUDENT_PLAN_NOT_FOUND` |
| `save_plan(…, p_class_type_ids, p_category_quotas?, p_validity?)` | admin | plan, estilos y cupos en una transacción | `INVALID_QUOTA`, `CATEGORY_NOT_FOUND` |
| `register_payment(p_student_id, p_amount, p_method, …, p_receipt_path?)` / `void_payment(p_payment_id, p_reason)` | admin | comprobante en `<student_id>/…`; anular exige motivo | `INVALID_AMOUNT`, `INVALID_RECEIPT_PATH`, `REASON_REQUIRED`, `PAYMENT_NOT_FOUND`, `ALREADY_VOIDED` |
| `complete_onboarding(…)` / `update_my_profile(…)` | autenticado (incluye pendientes) | nombre, celular colombiano, cumpleaños, política de datos (Ley 1581) e imagen | `INVALID_NAME`, `INVALID_PHONE`, `INVALID_BIRTH_DATE`, `DATA_POLICY_REQUIRED` |

**Analítica** (solo admin): `admin_subscriptions_overview`, `admin_revenue_report`, `admin_outstanding_balance`, `admin_renewal_report`, `admin_occupancy_report`, `admin_inactive_students`, `admin_at_risk_students`, `admin_month_birthdays`.

**Internas** (sin acceso desde la API): `_find_valid_plan`, `_plan_reason`, `_plan_lookup`, `_assign_plan_core`, `_promote_waitlist`, `_renumber_waitlist`, `_notify`, `_session_label`, `_generate_sessions`, `_generate_sessions_range`, `_normalize_phone`, `_validate_profile_input`, `_birthday_in_year`, `_month_start`, `_month_end`, `_audit`, `expire_student_plans`.

**Cron:** `pg_cron` corre `expire_student_plans()` a diario (05:05 UTC = 00:05 Bogotá). Las RPCs ya tratan `expires_on < hoy` como vencido aunque el cron no haya corrido. El Postgres de docker no trae `pg_cron`: ahí se llama a mano.

## Storage

Bucket privado `payment-receipts` (5 MB; jpeg/png/webp/pdf), ruta `<student_id>/<uuid>.<ext>`. Solo admin lee, sube y borra; se muestran con URLs firmadas.

## Seed y datos de prueba

- `seed.sql` (idempotente, como `postgres`): categorías Twerk/Urbano, estilos, salones, fichas de profes, los 12 planes con sus cupos y un horario de ejemplo con sesiones del mes actual y el siguiente. Supuestos: Flex/Yoga/Gimnasia es Urbano; Shake = 4 sesiones y Jiggle = 8.
- Usuarios de prueba (`@felinas.test`): **solo** en `docker/init/20-dev-users.sql`, nunca en producción.

## Tests (`pnpm db:test`)

`scripts/db-test.sh` levanta un Postgres desechable, aplica migraciones, seed y usuarios de prueba, y corre cada `tests/*.test.sql` en una transacción que se revierte. Corre también en CI.

- `tests/_helpers.sql`: aserciones (`test.eq`, `test.ok`, `test.throws(sql, hint)`, `test.denied`), cambio de usuario (`test.as_user`, `test.as_postgres`) y fixtures (`test.make_session`, `test.give_plan`).
- Un archivo por área: reservas, asistencia, planes, pagos, roles y auditoría. `pnpm db:test 03_plans` corre solo los que coinciden; `KEEP_DB=1` deja la base arriba (puerto 54339).
