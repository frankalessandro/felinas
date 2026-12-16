import { Link } from '@tanstack/react-router'
import { ArrowRight, Sun } from 'lucide-react'
import { useState } from 'react'
import { Illustration } from '@/components/illustrations/Illustration'
import { AsyncContent, Card, SectionTitle, Skeleton } from '@/components/ui'
import { getTodayKey } from '@/features/attendance/day'
import type { SessionWithDetails } from '@/features/schedule/types'
import { CancelSessionDialog } from '@/features/sessions-admin/components/CancelSessionDialog'
import { formatters, toDateKey } from '@/lib/dates'
import { SessionRow } from './SessionRow'

interface TodayCardProps {
  sessions: SessionWithDetails[] | undefined
  isLoading: boolean
  error: Error | null
  onRetry: () => void
}

function describeToday(sessions: SessionWithDetails[], now: number): string {
  const active = sessions.filter((session) => session.status === 'scheduled')
  if (active.length === 0) return 'Hoy no hay clases programadas.'
  const pending = active.filter((session) => new Date(session.ends_at).getTime() > now).length
  const booked = active.reduce((sum, session) => sum + session.booked_count, 0)
  const classes = active.length === 1 ? '1 clase' : `${active.length} clases`
  const people = booked === 1 ? '1 reserva' : `${booked} reservas`
  if (pending === 0) return `${classes} hoy, ya terminaron. Revisa que la lista esté pasada.`
  return `${classes} y ${people} hoy.`
}

/** Pieza principal del inicio admin: qué pasa hoy y pasar lista a un toque. */
export function TodayCard({ sessions, isLoading, error, onRetry }: TodayCardProps) {
  const [now] = useState(() => Date.now())
  const [cancelling, setCancelling] = useState<SessionWithDetails | null>(null)
  const todayKey = getTodayKey()
  const today = (sessions ?? []).filter((session) => toDateKey(session.starts_at) === todayKey)
  const nextDay = (sessions ?? []).find((session) => toDateKey(session.starts_at) > todayKey && session.status === 'scheduled')

  return (
    <Card variant="hero" role="region" aria-labelledby="today-title" className="flex flex-col gap-5 p-5 sm:p-6">
      <SectionTitle
        id="today-title"
        icon={Sun}
        tone="rosa"
        title="Hoy en la academia"
        description={isLoading ? 'Cargando…' : describeToday(today, now)}
      />
      <AsyncContent
        isLoading={isLoading}
        error={error}
        onRetry={onRetry}
        isEmpty={today.length === 0}
        loading={<Skeleton className="h-20" />}
        empty={
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line-strong/60 px-4 py-6 text-center sm:flex-row sm:text-left">
            <Illustration name="dance" className="h-20 shrink-0" />
            <div className="flex flex-col gap-1">
              <p className="font-display text-base font-bold">Día libre de clases</p>
              <p className="text-sm text-fg-muted">
                {nextDay
                  ? `La próxima es ${nextDay.class_type?.name ?? 'una clase'} el ${formatters.fullDate(nextDay.starts_at)} a las ${formatters.time(nextDay.starts_at)}.`
                  : 'No hay más clases programadas esta semana.'}
              </p>
              <Link
                to="/admin/agenda"
                className="mt-1 inline-flex min-h-11 items-center gap-1 self-center text-sm font-semibold text-rosa-hover underline-offset-4 hover:underline sm:self-start"
              >
                Ir a la agenda
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        }
      >
        <ul className="flex flex-col gap-2">
          {today.map((session) => (
            <SessionRow key={session.id} session={session} now={now} isToday onCancel={setCancelling} />
          ))}
        </ul>
      </AsyncContent>
      {cancelling && <CancelSessionDialog session={cancelling} open onOpenChange={(open) => !open && setCancelling(null)} />}
    </Card>
  )
}
