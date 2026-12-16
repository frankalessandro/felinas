import { ClipboardList, Hourglass, type LucideIcon, ShieldCheck, GraduationCap, Sparkles, UserPlus, ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { IconTile, type Tone } from '@/components/brand/IconTile'
import { Logo } from '@/components/layout/Logo'
import { NAVIGATION } from '@/components/layout/navigation'
import { cn } from '@/lib/cn'
import { getActiveLocalEmail, LOCAL_TEST_USERS, localUserHref, type LocalTestUser, type LocalUserKind } from '@/lib/localUser'

// Menú de `/` en desarrollo local: todas las vistas de cada rol, entrando con `?as=`. Los enlaces son
// <a> normales (recarga completa) porque el usuario de prueba se fija al cargar la página.

interface View {
  path: string
  label: string
  icon: LucideIcon
}

interface RoleGroup {
  kind: LocalUserKind
  title: string
  description: string
  icon: LucideIcon
  tone: Tone
  views: View[]
}

const toViews = (items: (typeof NAVIGATION)[keyof typeof NAVIGATION]): View[] =>
  items.map((item) => ({ path: String(item.to), label: item.label, icon: item.icon }))

const GROUPS: RoleGroup[] = [
  { kind: 'admin', title: 'Administración', description: 'Agenda, asistencia, membresías, reportes y gestión de la academia.', icon: ShieldCheck, tone: 'rosa', views: toViews(NAVIGATION.admin) },
  { kind: 'teacher', title: 'Profe', description: 'Su agenda, quién reservó y notas de seguimiento.', icon: Sparkles, tone: 'violeta', views: toViews(NAVIGATION.teacher) },
  { kind: 'student', title: 'Alumna', description: 'Reservar, historial, plan y perfil.', icon: GraduationCap, tone: 'cian', views: toViews(NAVIGATION.student) },
  {
    kind: 'pending',
    title: 'Cuenta nueva',
    description: 'Primer ingreso y espera de aprobación.',
    icon: UserPlus,
    tone: 'ambar',
    views: [
      { path: '/onboarding', label: 'Registro', icon: ClipboardList },
      { path: '/pending', label: 'Esperando aprobación', icon: Hourglass },
    ],
  },
]

export default function DevHome() {
  const activeEmail = getActiveLocalEmail()
  const activeUser = LOCAL_TEST_USERS.find((user) => user.email === activeEmail)

  return (
    <div className="min-h-dvh bg-bg px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-4">
            <Logo />
            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-rosa-hover">Desarrollo local</p>
              <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-[1.875rem]">
                Entra a cualquier vista <span className="text-gradient-felinas">con cualquier rol</span>
              </h1>
              <p className="max-w-2xl text-sm text-fg-muted">
                Cada enlace abre la vista con ese usuario de prueba, sin login. Queda fijo en la pestaña: abre varias pestañas para comparar roles. Este
                menú solo existe en <code className="text-fg">pnpm dev</code> con la base local; en producción <code className="text-fg">/</code> lleva al
                inicio del rol tras entrar con Google.
              </p>
            </div>
          </div>
          <p className="shrink-0 rounded-xl border border-line bg-surface px-3 py-2 text-xs text-fg-muted">
            Esta pestaña: <span className="font-semibold text-fg">{activeUser ? activeUser.label : (activeEmail ?? '—')}</span>
          </p>
        </header>

        <div className="grid gap-4 lg:grid-cols-2">
          {GROUPS.map((group) => (
            <RoleCard key={group.kind} group={group} users={LOCAL_TEST_USERS.filter((user) => user.kind === group.kind)} />
          ))}
        </div>
      </div>
    </div>
  )
}

function RoleCard({ group, users }: { group: RoleGroup; users: LocalTestUser[] }) {
  const [selected, setSelected] = useState(users[0])
  if (!selected) return null

  return (
    <section aria-labelledby={`dev-${group.kind}`} className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-5">
      <div className="flex items-start gap-3">
        <IconTile icon={group.icon} tone={group.tone} size="md" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id={`dev-${group.kind}`} className="font-display text-lg font-bold">
            {group.title}
          </h2>
          <p className="text-sm text-fg-muted">{group.description}</p>
        </div>
      </div>

      {users.length > 1 && (
        <div role="radiogroup" aria-label={`Usuario de ${group.title}`} className="flex flex-wrap gap-2">
          {users.map((user) => {
            const isSelected = user.alias === selected.alias
            return (
              <button
                key={user.alias}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setSelected(user)}
                className={cn(
                  'min-h-11 rounded-xl border px-3 text-left text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rosa',
                  isSelected ? 'border-rosa/60 bg-rosa-soft text-fg' : 'border-line bg-surface-2 text-fg-muted hover:border-line-strong hover:text-fg',
                )}
              >
                <span className="block font-semibold">{user.label}</span>
                <span className="block text-xs text-fg-subtle">{user.note}</span>
              </button>
            )
          })}
        </div>
      )}
      {users.length === 1 && (
        <p className="text-xs text-fg-subtle">
          <span className="font-semibold text-fg-muted">{selected.label}</span> · {selected.note}
        </p>
      )}

      <ul className="grid gap-2 sm:grid-cols-2">
        {group.views.map((view) => (
          <li key={view.path}>
            <a
              href={localUserHref(view.path, selected.alias)}
              className="group flex min-h-11 items-center gap-3 rounded-xl border border-line bg-surface-2 px-3 py-2 transition hover:border-rosa/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rosa"
            >
              <view.icon className="size-4 shrink-0 text-fg-muted group-hover:text-rosa-hover" aria-hidden />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-semibold">{view.label}</span>
                <span className="truncate font-mono text-[11px] text-fg-subtle">{view.path}</span>
              </span>
              <ArrowUpRight className="size-4 shrink-0 text-fg-subtle group-hover:text-rosa-hover" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
