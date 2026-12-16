import { useQuery } from '@tanstack/react-query'
import { Check, SlidersHorizontal } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { Avatar } from '@/components/ui'
import { cn } from '@/lib/cn'
import { describeAgendaFilters, type AgendaFilterValue } from '../agendaFilters'
import { sessionFormOptionsQuery } from '../queries'

interface AgendaFilterPanelProps extends AgendaFilterValue {
  onChange: (next: AgendaFilterValue) => void
}

interface ChipProps {
  selected: boolean
  onClick: () => void
  /** Hex del estilo: tiñe el chip seleccionado. */
  color?: string
  children: ReactNode
}

function Chip({ selected, onClick, color = 'var(--color-rosa)', children }: ChipProps) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onClick}
        style={{ ['--chip' as string]: color } as CSSProperties}
        className={cn(
          'inline-flex min-h-10 items-center gap-2 rounded-full border px-3 text-sm font-medium transition active:scale-[.97]',
          selected
            ? 'border-[var(--chip)] bg-[color-mix(in_srgb,var(--chip)_22%,transparent)] font-semibold text-fg'
            : 'border-line bg-surface-2/60 text-fg-muted hover:border-line-strong hover:text-fg',
        )}
      >
        {children}
        {selected && <Check className="size-3.5 text-fg" aria-hidden />}
      </button>
    </li>
  )
}

/**
 * Filtros de la agenda. Sin nada marcado se ve todo; tocar un chip muestra solo ese estilo o
 * ese profe, y tocarlo otra vez lo quita. Arriba se dice en palabras qué se está viendo.
 */
export function AgendaFilterPanel({ teacherId, classTypeId, onChange }: AgendaFilterPanelProps) {
  const options = useQuery(sessionFormOptionsQuery())
  const teachers = options.data?.teachers ?? []
  const classTypes = options.data?.classTypes ?? []
  const active = Boolean(teacherId || classTypeId)
  const summary = describeAgendaFilters({ teacherId, classTypeId }, options.data)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <p data-filter-title className="flex items-center gap-2 font-display text-base font-bold">
            <SlidersHorizontal className="size-4 text-rosa-hover" aria-hidden />
            Filtrar clases
          </p>
          {active && (
            <button type="button" onClick={() => onChange({})} className="min-h-9 rounded-lg px-2 text-xs font-semibold text-rosa-hover hover:bg-rosa-soft">
              Quitar filtros
            </button>
          )}
        </div>
        <p aria-live="polite" className="text-xs text-fg-muted">
          {summary ?? 'Viendo todas las clases. Toca un estilo o un profe para ver solo esas.'}
        </p>
      </div>

      <div role="group" aria-label="Filtrar por estilo">
        <p className="pb-2 text-sm font-semibold">Estilo</p>
        <ul className="flex flex-wrap gap-2">
          {classTypes.map((type) => {
            const selected = classTypeId === type.id
            return (
              <Chip key={type.id} selected={selected} color={type.color} onClick={() => onChange({ teacherId, classTypeId: selected ? undefined : type.id })}>
                <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: type.color }} />
                {type.name}
              </Chip>
            )
          })}
        </ul>
      </div>

      <div role="group" aria-label="Filtrar por profe">
        <p className="pb-2 text-sm font-semibold">Profe</p>
        <ul className="flex flex-wrap gap-2">
          {teachers.map((teacher) => {
            const selected = teacherId === teacher.id
            return (
              <Chip key={teacher.id} selected={selected} onClick={() => onChange({ classTypeId, teacherId: selected ? undefined : teacher.id })}>
                <span aria-hidden className="-ml-1.5">
                  <Avatar name={teacher.full_name} size="sm" className="size-6 text-[9px]" />
                </span>
                {teacher.full_name}
              </Chip>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
