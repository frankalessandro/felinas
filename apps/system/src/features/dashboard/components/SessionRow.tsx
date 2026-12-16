import { Link } from '@tanstack/react-router'
import { ClipboardCheck, MapPin, UserRound, XCircle } from 'lucide-react'
import { EventStatus, SeatPips } from '@/components/calendar'
import { Button, buttonVariants } from '@/components/ui'
import type { SessionWithDetails } from '@/features/schedule/types'
import { cn } from '@/lib/cn'
import { formatters } from '@/lib/dates'
import { isAtRisk, missingBookings } from '../weekRisk'

export interface SessionRowProps {
  session: SessionWithDetails
  now: number
  isToday: boolean
  onCancel: (session: SessionWithDetails) => void
}

/** Fila de una clase: hora, estilo, profe, cupos y la acción que toca (pasar lista o cancelar). */
export function SessionRow({ session, now, isToday, onCancel }: SessionRowProps) {
  const cancelled = session.status === 'cancelled'
  const done = !cancelled && now >= new Date(session.ends_at).getTime()
  const atRisk = isAtRisk(session, now)
  const missing = missingBookings(session)
  const color = session.class_type?.color ?? 'var(--color-rosa)'
  const title = session.title ?? session.class_type?.name ?? 'Clase'

  return (
    <li
      style={{ ['--chip' as string]: color }}
      className={cn(
        'relative grid grid-cols-[3.75rem_1fr] gap-3 overflow-hidden rounded-xl border bg-surface-2/60 p-3 pl-4 sm:grid-cols-[4.5rem_1fr]',
        atRisk ? 'border-warn/25' : 'border-line',
        (cancelled || done) && 'opacity-60',
      )}
    >
      <span aria-hidden className="absolute inset-y-2 left-1.5 w-1 rounded-full" style={{ background: atRisk ? 'var(--color-warn)' : color }} />
      <div className="flex flex-col items-end pt-0.5 text-right">
        <p className="whitespace-nowrap font-display text-sm font-bold leading-none tabular-nums sm:text-base">{formatters.time(session.starts_at)}</p>
        <p className="mt-1 whitespace-nowrap text-xs tabular-nums text-fg-subtle">{formatters.time(session.ends_at)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-44">
          {cancelled && <EventStatus label="Cancelada" tone="danger" className="mb-1" />}
          {done && <EventStatus label="Terminada" tone="neutral" className="mb-1" />}
          {session.kind === 'private' && !cancelled && <EventStatus label="Personalizada" tone="dorado" className="mb-1" />}
          {atRisk && (
            <EventStatus label={missing === 1 ? 'Falta 1 reserva para el mínimo' : `Faltan ${missing} reservas para el mínimo`} tone="warn" className="mb-1" />
          )}
          <p className="truncate font-display text-base font-bold leading-tight">{title}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-fg-muted">
            <span className="inline-flex items-center gap-1">
              <UserRound className="size-3.5" aria-hidden />
              {session.teacher?.full_name ?? 'Sin profe'}
            </span>
            {session.room && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden />
                {session.room.name}
              </span>
            )}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          <div className="flex min-w-24 flex-1 flex-col gap-1 sm:flex-none">
            <SeatPips booked={session.booked_count} capacity={session.capacity} color={color} />
            {session.kind === 'group' && !cancelled && (
              <p className="text-[11px] text-fg-subtle">
                Mínimo <span className="font-semibold tabular-nums">{session.min_bookings}</span>
              </p>
            )}
          </div>
          {atRisk && (
            <Button variant="danger" size="sm" className="min-h-11" onClick={() => onCancel(session)}>
              <XCircle className="size-4" aria-hidden />
              Cancelar
            </Button>
          )}
          {isToday && !cancelled && !atRisk && (
            <Link
              to="/admin/attendance"
              search={{ session: session.id }}
              className={buttonVariants({ variant: 'secondary', size: 'sm', className: 'min-h-11' })}
            >
              <ClipboardCheck className="size-4" aria-hidden />
              Pasar lista
            </Link>
          )}
        </div>
      </div>
    </li>
  )
}
