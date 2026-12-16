import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { getActiveAgendaFilters, type AgendaFilterValue } from '../agendaFilters'
import { sessionFormOptionsQuery } from '../queries'

interface ActiveFilterChipsProps extends AgendaFilterValue {
  onChange: (next: AgendaFilterValue) => void
}

/** Sobre el calendario: qué filtros están puestos, cada uno con su ✕. Sin filtros no se pinta. */
export function ActiveFilterChips({ teacherId, classTypeId, onChange }: ActiveFilterChipsProps) {
  const options = useQuery(sessionFormOptionsQuery())
  const active = getActiveAgendaFilters({ teacherId, classTypeId }, options.data)
  if (active.length === 0) return null

  return (
    <div role="group" aria-label="Filtros activos" className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold text-fg-subtle">Viendo solo:</span>
      {active.map((filter) => (
        <button
          key={filter.key}
          type="button"
          onClick={() => onChange({ teacherId, classTypeId, [filter.key]: undefined })}
          aria-label={`Quitar filtro ${filter.label}`}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-rosa/40 bg-rosa-soft pl-3 pr-2 text-sm font-semibold text-fg transition hover:border-rosa"
        >
          {filter.color && <span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: filter.color }} />}
          {filter.label}
          <X className="size-4 text-fg-muted" aria-hidden />
        </button>
      ))}
      {active.length > 1 && (
        <button type="button" onClick={() => onChange({})} className="min-h-9 rounded-lg px-2 text-xs font-semibold text-rosa-hover hover:bg-rosa-soft">
          Quitar todos
        </button>
      )}
    </div>
  )
}
