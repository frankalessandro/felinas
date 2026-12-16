# Primera build de producción (beta controlada)

Estado del panel (`apps/system`) para las primeras pruebas con usuarias reales. Se actualiza a medida que se cierran brechas: marca `[x]` y anota la fecha.

## Qué se hizo (2026-12-15)

- **Sin cambio de rol en la app.** Se eliminó el selector de usuario de prueba (`LocalUserSwitcher`) y la función `dev_users()` del Postgres local. Ya se había quitado el "ver como" (DevBar, BetaRolePicker, `/beta`). El rol de cada cuenta solo lo cambia la super admin (o un admin para profes y alumnas) desde Solicitudes/Usuarios, y lo aplica la base (`protect_profile_fields`, `approve_user`).
- **Sin datos de demostración.** Se borró la ruta `/showcase` y `components/ui/__showcase__` (calendario con clases y nombres inventados). Todas las vistas leen de la base; cuando no hay datos muestran estados vacíos.
- **El modo local no llega a producción.** El cliente de PostgREST local (`lib/localDb.ts`) solo se usa con `import.meta.env.DEV`, y `lib/env.ts` lee las variables una por una: el bundle de producción ya no trae la clave JWT de desarrollo, el usuario de prueba ni la URL local, aunque estén en el `.env` de quien compila.
- **Textos genéricos.** Placeholder de Instagram de profes pasa de la cuenta real a `@usuario`.
- **Correcciones vistas en el recorrido:**
  - Inicio de alumna sin plan decía "Tu plan no es por paquete"; ahora dice "Sin plan activo".
  - Mis alumnas (profe) mostraba "última" para una clase futura; ahora dice "próxima".
- Verificado: `pnpm typecheck`, `pnpm lint`, `pnpm build` y `pnpm db:test` en verde.

**Menú de vistas en `/` (dev)** (`features/dev/components/DevHome.tsx`): todas las vistas de cada rol con su usuario de prueba, un clic y sin login.

**Entrar por URL con cualquier rol en dev** (`lib/localUser.ts`): `?as=admin|admin2|profe|alumna|alumna2|alumna3|pendiente` en cualquier ruta, p. ej. `http://localhost:5173/teacher/agenda?as=profe`. Queda fijo en la pestaña (sessionStorage). Solo en `pnpm dev` con `VITE_USE_LOCAL_DB=true`; el build de producción no lo incluye (verificado en `dist/`) y exige login con Google. Detalle en `docker/README.md`.

## Brechas antes de abrir a usuarias

**Bloqueantes (sin esto no arranca la beta)**

- [ ] Aplicar en Supabase de producción `20261119000001_super_admin_and_role_guards.sql` y `20261119000002_audit_log.sql` con `pnpm db:push`, **antes** de desplegar el frontend (renombran `is_developer` y `admin_emails`). Antes del primer push: `supabase link` y `migration repair` de las 20 ya aplicadas (procedimiento exacto en `supabase/README.md` → *Primera vez con la CLI*). Verificado el 2026-12-15 contra el API: producción **no** las tiene (no existen `audit_log`, `super_admin_emails` ni `is_super()`; sigue `admin_emails`).
- [x] 2026-12-15: CLI de Supabase en el repo (`supabase/config.toml`, scripts `db:status`, `db:push`, `db:types`) y flujo documentado en `supabase/README.md`. Falta hacer el `link` (necesita tu login de Supabase).
- [ ] Verificar que la versión de Postgres del proyecto coincide con `config.toml` (17); `supabase link` avisa si no.
- [ ] Verificar en producción que `oficial.felinas@gmail.com` quedó con `is_super = true` y que no hay otra cuenta admin que no corresponda.
- [ ] Desplegar el panel en Cloudflare Workers (`wrangler deploy`) con `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` como variables del build. `VITE_USE_LOCAL_DB` no debe existir allí.
- [ ] Supabase Auth: agregar el dominio del panel en *Site URL* / *Redirect URLs*, y el origen en las credenciales OAuth de Google. Hoy `redirectTo` es `window.location.origin`.
- [ ] Confirmar que `pg_cron` corre `expire-student-plans` (diario 05:05 UTC) en el proyecto de producción.
- [ ] Cargar el horario de diciembre/enero desde la app (Clases → Horarios → generar sesiones). Las migraciones solo sembraron el catálogo y el calendario de octubre.

**Reglas de negocio por confirmar con la academia** (ver CLAUDE.md §2 y §4)

- [ ] Plan asignado a mitad de mes: hoy recibe el plan completo y vence a fin de mes. ¿Se prorratea?
- [ ] Alumnas menores de edad: ¿se exige acudiente? Hoy no se pide.
- [ ] Reemplazo de profe en una sesión: el modelo lo permite, falta acordar cómo se registra y se avisa.
- [ ] Texto de la política de tratamiento de datos (Ley 1581) revisado por la academia.

**Funcionalidad que falta o es limitada**

- [ ] Avisos solo dentro de la app (campana). No hay correo, push ni WhatsApp automático: una alumna que no abre la app no se entera de una clase cancelada o de que subió de la lista de espera.
- [ ] Comprobantes de pago (Storage) no se pueden probar en local; probarlos en producción con un pago real de prueba y anularlo después.
- [ ] Foto de profes por enlace (URL), no por subida de archivo.
- [ ] Eventos de la academia (shows, batallas, obras): la tabla `academy_events` existe con RLS, pero no hay pantalla para crearlos ni se muestran en el calendario.
- [ ] Sin monitoreo de errores (p. ej. Sentry) ni métricas de uso: durante la beta los errores solo se conocen si alguien los reporta.
- [ ] Sin canal de reporte dentro de la app: definir con las testers cómo reportar (WhatsApp de la academia, formulario…).

**Operación**

- [ ] Respaldo: confirmar que el plan de Supabase tiene backups diarios, o programar un `pg_dump` periódico.
- [ ] El CI corre en cada push a `main`; definir si la beta sale de `main` o de una rama/tag estable.
- [ ] Entorno de pruebas hospedado (staging): hoy no existe. Entrar sin login solo es seguro contra la base local de docker. Un staging en internet necesita su propio proyecto de Supabase con login real (o usuarios de prueba con contraseña), nunca un bypass de auth contra la base de producción.
- [ ] Usuarias de prueba: crear sus cuentas con Google, aprobarlas desde Solicitudes y asignarles un plan. No reutilizar los usuarios `@felinas.test` (solo existen en docker).
