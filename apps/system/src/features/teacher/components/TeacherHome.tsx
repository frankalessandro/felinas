import { Link } from '@tanstack/react-router'
import { CalendarDays, Coffee, Gauge, Sun, Users, type LucideIcon } from 'lucide-react'
import { GoalsChip } from '@/components/gamification'
import { AsyncContent, buttonVariants, PageHeader, SectionTitle } from '@/components/ui'
import { useCurrentProfile } from '@/features/auth/hooks/useAuth'
import { TeacherProgressCard } from '@/features/gamification/components/TeacherProgressCard'
import { useTeacherProgress } from '@/features/gamification/hooks/useTeacherProgress'
import { useWeekSessions } from '@/features/schedule/hooks/useWeekSessions'
import { formatters, getWeekStart } from '@/lib/dates'
import { computeWeekStats, findNextSession, getTodaySessions, getUpcomingThisWeek } from '../lib'
import type { Teacher } from '../types'
import { TodayClassCard } from './TodayClassCard'
import { WeekAhead } from './WeekAhead'

function getFirstName(fullName: string | null): string {
  return fullName?.trim().split(/\s+/)[0] ?? ''
}

function WeekFigure({ icon: Icon, tone, value, label }: { icon: LucideIcon; tone: string; value: string | number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 px-2 py-3 sm:flex-row sm:justify-center sm:gap-3">
      <Icon className={`size-5 shrink-0 ${tone}`} aria-hidden />
      <p className="flex flex-col items-center sm:items-start">
        <span className="font-display text-xl font-bold leading-none tabular-nums">{value}</span>
        <span className="text-xs text-fg-subtle">{label}</span>
      </p>
    </div>
  )
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/**
 * Inicio del profe: hoy es la pieza principal; al lado, su mes (metas e insignias). Debajo de hoy,
 * lo que le queda de la semana y sus cifras.
 */
export function TeacherHome({ teacher }: { teacher: Teacher }) {
  const profile = useCurrentProfile()
  const now = new Date()
  const week = useWeekSessions(getWeekStart(now), { teacherId: teacher.id })
  const { progress, isPending: progressPending } = useTeacherProgress(teacher.id, now)

  const sessions = week.data ?? []
  const stats = computeWeekStats(sessions)
  const today = getTodaySessions(sessions)
  const next = findNextSession(today)
  const upcoming = getUpcomingThisWeek(sessions, now)

  return (
    <div className="flex flex-col gap-6">
      <div className="relative isolate">
        <span aria-hidden className="pointer-events-none absolute -left-10 -top-16 -z-10 h-56 w-2/3 rounded-full bg-gradient-felinas opacity-[0.12] blur-3xl" />
        <PageHeader
          eyebrow={capitalize(formatters.fullDate(now))}
          title="Hola,"
          accent={getFirstName(profile.full_name) || getFirstName(teacher.full_name)}
          description="Tu función de hoy y cómo va tu mes en Felinas."
          actions={
            <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
              {!progressPending && <GoalsChip reached={progress.goals.filter((goal) => goal.reached).length} total={progress.goals.length} className="shrink-0" />}
              <Link to="/teacher/agenda" className={buttonVariants({ size: 'lg', variant: 'secondary', className: 'flex-1 sm:flex-none' })}>
                <CalendarDays className="size-5" aria-hidden />
                Mi agenda
              </Link>
            </div>
          }
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
          <AsyncContent isLoading={week.isLoading} error={week.error} onRetry={() => void week.refetch()}>
            <section aria-labelledby="teacher-today" className="flex flex-col gap-4">
              <SectionTitle id="teacher-today" icon={Sun} tone="rosa" title="Tus clases de hoy" description={today.length > 0 ? `${today.length} ${today.length === 1 ? 'clase' : 'clases'}` : undefined} />
              {today.length === 0 ? (
                <div className="flex items-center gap-4 rounded-2xl border border-dashed border-line-strong bg-surface/40 p-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-fg-subtle">
                    <Coffee className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold">Hoy no tienes clases</p>
                    <p className="text-sm text-fg-muted">Buen día para escribir notas de tus alumnas.</p>
                  </div>
                </div>
              ) : (
                <ol className="relative flex flex-col gap-4 sm:pl-6">
                  <span aria-hidden className="absolute bottom-4 left-2 top-4 hidden w-px bg-gradient-to-b from-rosa via-line-strong to-transparent sm:block" />
                  {today.map((session) => (
                    <li key={session.id} className="relative">
                      <span aria-hidden className="absolute -left-[1.6rem] top-6 hidden size-3 rounded-full border-2 border-rosa bg-bg sm:block" />
                      <TodayClassCard session={session} isNext={session.id === next?.id} isPast={new Date(session.ends_at) <= now} />
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section aria-label="Tu semana en cifras: clases, reservas y ocupación" className="grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-surface/60">
              <WeekFigure icon={CalendarDays} tone="text-violeta" value={stats.classes} label="Clases" />
              <WeekFigure icon={Users} tone="text-rosa-hover" value={stats.bookedStudents} label="Reservas" />
              <WeekFigure icon={Gauge} tone="text-cian" value={`${stats.occupancyPct}%`} label="Ocupación" />
            </section>

            <WeekAhead sessions={upcoming} />
          </AsyncContent>
        </div>

        {!progressPending && <TeacherProgressCard progress={progress} className="lg:col-span-5" />}
      </div>
    </div>
  )
}
