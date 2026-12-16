import { Link } from '@tanstack/react-router'
import { CalendarRange, ChevronRight } from 'lucide-react'
import { Card, getCapacityTone, SectionTitle } from '@/components/ui'
import type { SessionWithDetails } from '@/features/schedule/types'
import { cn } from '@/lib/cn'
import { formatters, toDateKey } from '@/lib/dates'

const FALLBACK_COLOR = '#ea1a62'

/** Para el profe, una clase llena es buena noticia: dorado, no rojo. */
const capacityText = {
  ok: 'text-fg-muted',
  warn: 'text-cian',
  danger: 'text-dorado',
} as const

/** Lo que le queda de la semana al profe, después de hoy: una fila por clase, a un toque del detalle. */
export function WeekAhead({ sessions }: { sessions: SessionWithDetails[] }) {
  return (
    <Card variant="muted" className="flex flex-col gap-3 p-5">
      <SectionTitle icon={CalendarRange} tone="violeta" title="Lo que viene esta semana" />
      {sessions.length === 0 ? (
        <p className="text-sm text-fg-subtle">No tienes más clases esta semana.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {sessions.map((session) => {
            const color = session.class_type?.color ?? FALLBACK_COLOR
            const tone = getCapacityTone(session.booked_count, session.capacity)
            return (
              <li key={session.id}>
                <Link
                  to="/teacher/agenda"
                  search={{ view: 'week', date: toDateKey(session.starts_at), session: session.id }}
                  className="group flex min-h-14 items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2 transition hover:border-line-strong"
                >
                  <span className="flex w-11 shrink-0 flex-col items-center rounded-lg bg-surface-2 py-1">
                    <span className="text-[10px] font-semibold uppercase text-fg-subtle">{formatters.weekdayShort(session.starts_at)}</span>
                    <span className="font-display text-base font-bold leading-none">{formatters.dayNumber(session.starts_at)}</span>
                  </span>
                  <span aria-hidden className="h-8 w-1 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{session.title ?? session.class_type?.name ?? 'Clase'}</span>
                    <span className="block whitespace-nowrap text-xs text-fg-subtle">{formatters.timeRange(session.starts_at, session.ends_at)}</span>
                  </span>
                  <span className={cn('shrink-0 text-xs font-semibold tabular-nums', capacityText[tone])}>
                    {session.booked_count}/{session.capacity}
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-fg-subtle transition group-hover:text-rosa-hover" aria-hidden />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
