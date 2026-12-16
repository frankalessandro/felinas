// Solo modo local (`pnpm dev` + VITE_USE_LOCAL_DB=true): elige el usuario de prueba desde la URL, sin
// login ni selector en pantalla. `?as=profe` en cualquier ruta entra con ese usuario; queda guardado
// en la pestaña (sessionStorage), así que se navega normal y cada pestaña puede ser un rol distinto.
// Nunca llega a producción: solo se usa detrás de `import.meta.env.DEV` (ver lib/supabase.ts y routes/index.tsx).

const AS_PARAM = 'as'
const SESSION_KEY = 'felinas.local-as'

export type LocalUserKind = 'admin' | 'teacher' | 'student' | 'pending'

export interface LocalTestUser {
  alias: string
  email: string
  label: string
  kind: LocalUserKind
  note: string
}

/** Usuarios de `docker/init/20-dev-users.sql`. */
export const LOCAL_TEST_USERS: LocalTestUser[] = [
  { alias: 'admin', email: 'admin@felinas.test', label: 'Super admin', kind: 'admin', note: 'Cuenta oficial: da y quita admins' },
  { alias: 'admin2', email: 'admin2@felinas.test', label: 'Admin', kind: 'admin', note: 'Opera todo, pero no asigna admins' },
  { alias: 'profe', email: 'profe@felinas.test', label: 'Profe', kind: 'teacher', note: 'Vinculada a la ficha de Angélica' },
  { alias: 'alumna1', email: 'alumna1@felinas.test', label: 'Alumna Uno', kind: 'student', note: 'Activa' },
  { alias: 'alumna2', email: 'alumna2@felinas.test', label: 'Alumna Dos', kind: 'student', note: 'Activa' },
  { alias: 'alumna3', email: 'alumna3@felinas.test', label: 'Alumna Tres', kind: 'student', note: 'Activa' },
  { alias: 'pendiente', email: 'pendiente@felinas.test', label: 'Registro pendiente', kind: 'pending', note: 'Sin onboarding ni aprobación' },
]

/** Alias cortos (más `super` y `alumna` por comodidad). También sirve el correo completo. */
// Función y no constante: un objeto armado al cargar el módulo no se elimina del bundle de producción.
function aliases(): Record<string, string> {
  return {
    ...Object.fromEntries(LOCAL_TEST_USERS.map((user) => [user.alias, user.email])),
    super: 'admin@felinas.test',
    alumna: 'alumna1@felinas.test',
  }
}

let launchedAtRoot = false
let activeEmail: string | null = null

function aliasToEmail(value: string): string | null {
  const normalized = value.trim().toLowerCase()
  if (normalized.includes('@')) return normalized
  return aliases()[normalized] ?? null
}

/** Lee `?as=` (y lo quita de la URL antes de que arranque el router); si no viene, el de la pestaña o el de VITE_LOCAL_USER. */
export function resolveLocalUser(fallback: string): string {
  const url = new URL(window.location.href)
  launchedAtRoot = url.pathname === '/'
  const requested = url.searchParams.get(AS_PARAM)
  if (requested !== null) {
    url.searchParams.delete(AS_PARAM)
    window.history.replaceState(window.history.state, '', url)
    const email = aliasToEmail(requested)
    if (email) window.sessionStorage.setItem(SESSION_KEY, email)
    // Alias inválido: sigue con el usuario que ya tenía la pestaña en vez de dejar la app en blanco.
    else console.error(`?${AS_PARAM}=${requested} no es un usuario de prueba. Usa: ${Object.keys(aliases()).join(', ')} o un correo @felinas.test.`)
  }
  activeEmail = window.sessionStorage.getItem(SESSION_KEY) ?? fallback
  return activeEmail
}

/**
 * La pestaña se abrió (o recargó) en `/`: ahí va el menú de vistas. Si se llega a `/` navegando dentro
 * de la app (logo, fin del onboarding…), sigue repartiendo al inicio del rol como en producción.
 */
export function wasLaunchedAtRoot(): boolean {
  return launchedAtRoot
}

/** Correo con el que está entrando esta pestaña. */
export function getActiveLocalEmail(): string | null {
  return activeEmail
}

export function localUserHref(path: string, alias: string): string {
  return `${path}?${AS_PARAM}=${alias}`
}
