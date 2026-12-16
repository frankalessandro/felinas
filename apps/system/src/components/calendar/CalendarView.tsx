import { useState, type ReactNode } from 'react'
import { addDays, addMonths, startOfMonth } from 'date-fns'
import { Button, Dialog } from '@/components/ui'
import { TABLET_QUERY, useEffectiveCalendarView } from './useEffectiveCalendarView'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { academyToday, getWeekStart, isSameAcademyMonth, toAcademyTime, type CalendarViewMode } from '@/lib/dates'
import { AgendaList } from './AgendaList'
import { CalendarToolbar } from './CalendarToolbar'
import { DayStrip } from './DayStrip'
import { MiniMonth } from './MiniMonth'
import { MonthGrid } from './MonthGrid'
import { WeekGrid } from './WeekGrid'
import type { CalendarEvent, CalendarHighlight } from './types'

const NO_HIGHLIGHTS: CalendarHighlight[] = []
interface CalendarViewProps {
  view: CalendarViewMode
  onViewChange: (view: CalendarViewMode) => void
  /** Fecha ancla: define el mes/semana visible y, en móvil, el día seleccionado. */
  date: Date
  onDateChange: (date: Date) => void
  events: CalendarEvent[]
  onEventClick?: (event: CalendarEvent) => void
  /** Eventos de la academia (shows, batallas): se pintan aparte, en dorado, y no son clases. */
  highlights?: CalendarHighlight[]
  onHighlightClick?: (highlight: CalendarHighlight) => void
  /** Hueco vacío en la semana (ej. crear clase). */
  onSlotClick?: (date: Date) => void
  /** Acción a la derecha de cada tarjeta en la agenda móvil (ej. Reservar). */
  renderAction?: (event: CalendarEvent) => ReactNode
  /**
   * Filtros en vertical. En escritorio ancho viven en el panel lateral; en tablet y móvil, en una
   * hoja que abre el botón "Filtros".
   */
  filters?: ReactNode
  activeFilters?: number
  /** Contenido extra del panel lateral de escritorio (ej. resumen de la semana). */
  aside?: ReactNode
  /** Botones de la barra (ej. "Nueva clase"). */
  actions?: ReactNode
  /** Resumen de filtros activos bajo la barra, visible en todos los tamaños. */
  filterSummary?: ReactNode
}

/** Al saltar de mes, quedarse en hoy si cae en ese mes; si no, en el día 1. */
function monthAnchor(target: Date): Date {
  const today = academyToday()
  return isSameAcademyMonth(target, today) ? today : toAcademyTime(startOfMonth(toAcademyTime(target)))
}

/**
 * Calendario de las tres agendas (admin, profe, alumna).
 * - Escritorio ancho (xl): panel lateral con mini mes + filtros, y semana o mes a toda altura.
 * - Tablet: semana o mes a todo el ancho; filtros en hoja.
 * - Móvil: tira de la semana + lista del día. El mes completo y los filtros se abren en hojas.
 */
export function CalendarView({
  view,
  onViewChange,
  date,
  onDateChange,
  events,
  onEventClick,
  highlights = NO_HIGHLIGHTS,
  onHighlightClick,
  onSlotClick,
  renderAction,
  filters,
  activeFilters = 0,
  aside,
  actions,
  filterSummary,
}: CalendarViewProps) {
  const isTablet = useMediaQuery(TABLET_QUERY)
  const step = useEffectiveCalendarView(view)
  const [monthPickerOpen, setMonthPickerOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)

  function shift(direction: 1 | -1) {
    onDateChange(step === 'month' ? monthAnchor(addMonths(toAcademyTime(date), direction)) : addDays(toAcademyTime(date), 7 * direction))
  }

  function openWeek(day: Date) {
    onDateChange(day)
    onViewChange('week')
  }

  function pickDay(day: Date) {
    onDateChange(day)
    setMonthPickerOpen(false)
  }

  const sidebar = (
    <aside
      aria-label="Navegación del calendario"
      className="hide-scrollbar sticky top-20 hidden max-h-[calc(100dvh-6rem)] w-64 shrink-0 flex-col gap-4 self-start overflow-y-auto pb-2 xl:flex"
    >
      <div className="rounded-2xl border border-line/70 bg-surface/50 p-3">
        <MiniMonth key={toAcademyTime(date).getMonth()} date={date} onSelect={onDateChange} events={events} highlightWeek={view === 'week'} />
      </div>
      {aside}
      {filters && <div className="rounded-2xl border border-line/70 bg-surface/50 p-3">{filters}</div>}
    </aside>
  )

  return (
    <div className="flex gap-6">
      {sidebar}

      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <CalendarToolbar
          view={view}
          date={date}
          onPrev={() => shift(-1)}
          onNext={() => shift(1)}
          onToday={() => onDateChange(academyToday())}
          onViewChange={onViewChange}
          onOpenMonthPicker={() => setMonthPickerOpen(true)}
          onOpenFilters={filters ? () => setFiltersOpen(true) : undefined}
          activeFilters={activeFilters}
          actions={actions}
        />
        {filterSummary}

        {!isTablet && (
          <>
            <DayStrip weekStart={getWeekStart(date)} events={events} highlights={highlights} selectedDay={date} onSelect={onDateChange} />
            <AgendaList
              days={[date]}
              events={events}
              highlights={highlights}
              onHighlightClick={onHighlightClick}
              onEventClick={onEventClick}
              renderAction={renderAction}
            />
          </>
        )}
        {isTablet && view === 'month' && (
          <MonthGrid
            date={date}
            events={events}
            highlights={highlights}
            onDayClick={openWeek}
            onEventClick={onEventClick}
            onHighlightClick={onHighlightClick}
          />
        )}
        {isTablet && view === 'week' && (
          <WeekGrid
            weekStart={getWeekStart(date)}
            events={events}
            highlights={highlights}
            onHighlightClick={onHighlightClick}
            onEventClick={onEventClick}
            onSlotClick={onSlotClick}
          />
        )}
      </div>

      <Dialog open={monthPickerOpen} onOpenChange={setMonthPickerOpen} title="Ir a una fecha">
        <MiniMonth key={toAcademyTime(date).getMonth()} date={date} onSelect={pickDay} events={events} className="pb-2" />
      </Dialog>

      {filters && (
        <Dialog
          open={filtersOpen}
          onOpenChange={setFiltersOpen}
          variant="side"
          title="Filtrar clases"
          footer={
            <Button className="w-full" onClick={() => setFiltersOpen(false)}>
              Ver clases
            </Button>
          }
        >
          {/* El panel trae su propio título para la barra lateral; en la hoja ya lo da el diálogo. */}
          <div className="[&_[data-filter-title]]:sr-only">{filters}</div>
        </Dialog>
      )}
    </div>
  )
}
