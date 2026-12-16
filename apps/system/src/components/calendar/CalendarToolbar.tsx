import type { ReactNode } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn } from '@/lib/cn'
import { getWeekDays, getWeekStart, isSameAcademyDay, toAcademyTime, type CalendarViewMode } from '@/lib/dates'
import { formatWeekRange } from './lib'

const VIEW_OPTIONS: { value: CalendarViewMode; label: string }[] = [
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
]

const PERIOD_NAME: Record<CalendarViewMode, string> = { month: 'Mes', week: 'Semana' }

interface CalendarToolbarProps {
  view: CalendarViewMode
  date: Date
  onPrev: () => void
  onNext: () => void
  onToday: () => void
  onViewChange: (view: CalendarViewMode) => void
  /** Móvil: el título abre la hoja con el mes completo. */
  onOpenMonthPicker: () => void
  /** Si hay filtros que no caben en pantalla, botón con contador que abre su hoja. */
  onOpenFilters?: () => void
  activeFilters?: number
  /** Botones del caller (ej. "Nueva clase"), a la derecha. */
  actions?: ReactNode
}

const navButton = 'grid size-10 place-items-center rounded-lg text-fg-muted transition hover:bg-surface-3 hover:text-fg active:scale-95'

function periodTitle(view: CalendarViewMode, date: Date): { main: string; sub: string } {
  const d = toAcademyTime(date)
  if (view === 'week') return { main: formatWeekRange(getWeekDays(getWeekStart(date))), sub: '' }
  return { main: format(d, 'MMMM', { locale: es }), sub: format(d, 'yyyy') }
}

function FiltersButton({ onClick, count, className }: { onClick: () => void; count: number; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={count > 0 ? `Filtros (${count} activos)` : 'Filtros'}
      className={cn(
        'relative inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 font-display text-sm font-semibold transition',
        count > 0 ? 'border-rosa/50 bg-rosa-soft text-rosa-hover' : 'border-line bg-surface-2 text-fg-muted hover:text-fg',
        className,
      )}
    >
      <SlidersHorizontal className="size-4" aria-hidden />
      <span className="hidden sm:inline">Filtros</span>
      {count > 0 && (
        <span className="grid size-5 place-items-center rounded-full bg-rosa text-[11px] font-bold text-white tabular-nums">{count}</span>
      )}
    </button>
  )
}

/**
 * Una sola fila. Escritorio/tablet: periodo · navegación · vista · acciones.
 * Móvil: mes tocable (abre el selector) · hoy · flechas de semana · filtros.
 */
export function CalendarToolbar({
  view,
  date,
  onPrev,
  onNext,
  onToday,
  onViewChange,
  onOpenMonthPicker,
  onOpenFilters,
  activeFilters = 0,
  actions,
}: CalendarToolbarProps) {
  const { main, sub } = periodTitle(view, date)
  const isToday = isSameAcademyDay(date, new Date())

  return (
    <>
      {/* Móvil: mes tocable + herramientas; debajo, la semana con sus flechas. */}
      <div className="flex flex-col gap-1 md:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenMonthPicker}
            aria-label={`Elegir fecha, ${format(toAcademyTime(date), "MMMM 'de' yyyy", { locale: es })}`}
            className="-ml-1 mr-auto inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-xl px-1 font-display text-2xl font-extrabold capitalize active:bg-surface-2"
          >
            <span className="truncate">{format(toAcademyTime(date), 'MMMM', { locale: es })}</span>
            <ChevronDown className="size-5 shrink-0 text-rosa-hover" aria-hidden />
          </button>
          {onOpenFilters && <FiltersButton onClick={onOpenFilters} count={activeFilters} />}
          {actions}
        </div>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Semana anterior" onClick={onPrev} className={navButton}>
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <p aria-live="polite" className="min-w-0 flex-1 text-center text-sm font-semibold text-fg-muted">
            {formatWeekRange(getWeekDays(getWeekStart(date)))}
          </p>
          <button type="button" aria-label="Semana siguiente" onClick={onNext} className={navButton}>
            <ChevronRight className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={onToday}
            disabled={isToday}
            className="min-h-11 rounded-xl px-3 font-display text-sm font-semibold text-rosa-hover active:bg-surface-2 disabled:text-fg-subtle"
          >
            Hoy
          </button>
        </div>
      </div>

      {/* Tablet y escritorio */}
      <div className="hidden flex-wrap items-center gap-3 md:flex">
        <div className="flex items-center rounded-xl border border-line bg-surface-2 p-0.5">
          <button type="button" aria-label={`${PERIOD_NAME[view]} anterior`} onClick={onPrev} className={navButton}>
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={onToday}
            disabled={isToday}
            className="min-h-10 rounded-lg px-3 font-display text-sm font-semibold text-fg transition hover:bg-surface-3 disabled:text-fg-subtle disabled:hover:bg-transparent"
          >
            Hoy
          </button>
          <button type="button" aria-label={`${PERIOD_NAME[view]} siguiente`} onClick={onNext} className={navButton}>
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>
        <h2 aria-live="polite" className="min-w-0 font-display text-xl font-bold capitalize leading-tight tracking-tight lg:text-2xl">
          {main}
          {sub && <span className="ml-2 font-medium text-fg-subtle">{sub}</span>}
        </h2>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {onOpenFilters && <FiltersButton onClick={onOpenFilters} count={activeFilters} className="xl:hidden" />}
          <div role="radiogroup" aria-label="Vista del calendario" className="relative grid grid-cols-2 rounded-xl border border-line bg-surface-2 p-0.5">
            <span
              aria-hidden
              className={cn(
                'absolute inset-y-0.5 left-0.5 w-[calc(50%-0.125rem)] rounded-lg bg-surface-3 ring-1 ring-line-strong transition-transform duration-200 motion-reduce:transition-none',
                view === 'month' && 'translate-x-full',
              )}
            />
            {VIEW_OPTIONS.map((option) => {
              const selected = option.value === view
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onViewChange(option.value)}
                  className={cn(
                    'relative min-h-10 rounded-lg px-4 font-display text-sm font-semibold transition-colors',
                    selected ? 'text-fg' : 'text-fg-muted hover:text-fg',
                  )}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
          {actions}
        </div>
      </div>
    </>
  )
}
