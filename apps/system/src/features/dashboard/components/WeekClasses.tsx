import { CalendarRange } from 'lucide-react'
import { useState } from 'react'
import { AsyncContent, Card, EmptyState, SectionTitle, Skeleton } from '@/components/ui'
import { getTodayKey } from '@/features/attendance/day'
import type { SessionWithDetails } from '@/features/schedule/types'
import { CancelSessionDialog } from '@/features/sessions-admin/components/CancelSessionDialog'
import { formatters, toDateKey } from '@/lib/dates'
import { countAtRisk } from '../weekRisk'
import { SessionRow } from './SessionRow'

interface WeekClassesProps {
  sessions: SessionWithDetails[] | undefined
  isLoading: boolean
  error: Error | null
  onRetry: () => void
}

function groupByDay(sessions: SessionWithDetails[]): [string, SessionWithDetails[]][] {
  const groups = new Map<string, SessionWithDetails[]>()
  for (const session of sessions) {
    const key = toDateKey(session.starts_at)
    groups.set(key, [...(groups.get(key) ?? []), session])
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))
}

/**
 * Lo que queda de la semana (desde mañana): hoy vive en su propia tarjeta y los días pasados ya no
 * piden decisiones. Las clases que no llegan al mínimo se resaltan con el botón para cancelarlas.
 */
export function WeekClasses({ sessions, isLoading, error, onRetry }: WeekClassesProps) {
  const [now] = useState(() => Date.now())
  const [cancelling, setCancelling] = useState<SessionWithDetails | null>(null)
  const todayKey = getTodayKey()
  const upcoming = (sessions ?? []).filter((session) => toDateKey(session.starts_at) > todayKey)
  const atRiskCount = countAtRisk(upcoming, now)

  return (
    <Card aria-labelledby="week-title" role="region" className="flex flex-col gap-5 p-5">
      <SectionTitle
        id="week-title"
        icon={CalendarRange}
        tone="violeta"
        title="Lo que queda de la semana"
        description="Las que no llegan al mínimo de reservas se marcan para que decidas si las cancelas."
        aside={
          atRiskCount > 0 && (
            <span className="rounded-full bg-warn-soft px-2.5 py-1 text-xs font-bold tabular-nums text-warn">{atRiskCount} en riesgo</span>
          )
        }
      />
      <AsyncContent
        isLoading={isLoading}
        error={error}
        onRetry={onRetry}
        isEmpty={upcoming.length === 0}
        loading={
          <>
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </>
        }
        empty={<EmptyState illustration="calendar" title="No quedan clases esta semana" description="Genera las sesiones desde la agenda o programa una." />}
      >
        <div className="flex flex-col gap-5">
          {groupByDay(upcoming).map(([dayKey, daySessions]) => (
            <section key={dayKey} aria-label={formatters.fullDate(daySessions[0]?.starts_at ?? dayKey)} className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-fg-subtle">
                {formatters.fullDate(daySessions[0]?.starts_at ?? dayKey)}
              </h3>
              <ul className="flex flex-col gap-2">
                {daySessions.map((session) => (
                  <SessionRow key={session.id} session={session} now={now} isToday={false} onCancel={setCancelling} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </AsyncContent>
      {cancelling && <CancelSessionDialog session={cancelling} open onOpenChange={(open) => !open && setCancelling(null)} />}
    </Card>
  )
}
