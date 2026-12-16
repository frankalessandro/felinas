import { useState } from 'react'
import { addMonths, format, startOfMonth } from 'date-fns'
import { es } from 'date-fns/locale'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import { formatters, getMonthGridDays, getWeekStart, isSameAcademyDay, isSameAcademyMonth, toAcademyTime, toDateKey } from '@/lib/dates'
import { groupEventsByDay } from './lib'
import type { CalendarEvent } from './types'

const WEEKDAY_INITIALS = ['D', 'L', 'M', 'M', 'J', 'V', 'S']
const MAX_DOTS = 3

interface MiniMonthProps {
  /** Día seleccionado; el mes visible arranca en el suyo. */
  date: Date
  onSelect: (day: Date) => void
  /** Eventos cargados: pintan puntos en los días con clase (solo los del periodo ya consultado). */
  events?: CalendarEvent[]
  /** Resalta la semana del día seleccionado (vista semanal). */
  highlightWeek?: boolean
  className?: string
}

function sameWeek(a: Date, b: Date): boolean {
  return toDateKey(getWeekStart(a)) === toDateKey(getWeekStart(b))
}

/** Mes compacto para saltar de fecha: panel lateral en escritorio y hoja en móvil. */
export function MiniMonth({ date, onSelect, events = [], highlightWeek = false, className }: MiniMonthProps) {
  const [visible, setVisible] = useState(() => toAcademyTime(startOfMonth(toAcademyTime(date))))
  const days = getMonthGridDays(visible)
  const byDay = groupEventsByDay(events, days)
  const today = new Date()

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center justify-between">
        <p aria-live="polite" className="pl-1 font-display text-sm font-bold capitalize">
          {format(visible, 'MMMM yyyy', { locale: es })}
        </p>
        <div className="flex">
          <button
            type="button"
            aria-label="Mes anterior"
            onClick={() => setVisible((current) => addMonths(current, -1))}
            className="grid size-9 place-items-center rounded-lg text-fg-muted transition hover:bg-surface-3 hover:text-fg"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Mes siguiente"
            onClick={() => setVisible((current) => addMonths(current, 1))}
            className="grid size-9 place-items-center rounded-lg text-fg-muted transition hover:bg-surface-3 hover:text-fg"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-fg-subtle" aria-hidden>
        {WEEKDAY_INITIALS.map((initial, index) => (
          <span key={index} className="py-1">
            {initial}
          </span>
        ))}
      </div>
      <div role="grid" aria-label={formatters.monthYear(visible)} className="grid grid-cols-7 gap-y-0.5">
        {days.map((day) => {
          const key = toDateKey(day)
          const dayEvents = byDay.get(key) ?? []
          const selected = isSameAcademyDay(day, date)
          const isToday = isSameAcademyDay(day, today)
          const inMonth = isSameAcademyMonth(day, visible)
          const inWeek = highlightWeek && sameWeek(day, date)
          return (
            <button
              key={key}
              type="button"
              role="gridcell"
              aria-selected={selected}
              aria-label={`${formatters.fullDate(day)}${dayEvents.length ? `, ${dayEvents.length === 1 ? '1 clase' : `${dayEvents.length} clases`}` : ''}`}
              onClick={() => onSelect(day)}
              className={cn(
                'group flex h-11 flex-col items-center justify-center gap-0.5 transition-colors',
                inWeek && 'bg-rosa-soft/50',
              )}
            >
              <span
                className={cn(
                  'grid size-8 place-items-center rounded-full text-[13px] font-semibold tabular-nums transition',
                  selected
                    ? 'bg-rosa text-white shadow-glow'
                    : isToday
                      ? 'text-rosa-hover ring-1 ring-rosa'
                      : inMonth
                        ? 'text-fg group-hover:bg-surface-3'
                        : 'text-fg-subtle/60 group-hover:bg-surface-3',
                )}
              >
                {formatters.dayNumber(day)}
              </span>
              <span aria-hidden className="flex h-1 items-center gap-0.5">
                {dayEvents.slice(0, MAX_DOTS).map((event) => (
                  <span key={event.id} className={cn('size-1 rounded-full', event.status === 'cancelled' && 'opacity-40')} style={{ background: event.color }} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
