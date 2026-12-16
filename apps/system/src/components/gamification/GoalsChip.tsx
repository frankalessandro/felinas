import { Trophy } from 'lucide-react'
import { cn } from '@/lib/cn'

interface GoalsChipProps {
  reached: number
  total: number
  /** Periodo de las metas, ej. "del mes". */
  period?: string
  className?: string
}

/** Resumen de metas cumplidas; dorado y con brillo cuando se cumplen todas. */
export function GoalsChip({ reached, total, period = 'del mes', className }: GoalsChipProps) {
  if (total === 0) return null
  const all = reached >= total
  return (
    <span
      className={cn(
        'inline-flex min-h-9 items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ring-1 ring-inset',
        all ? 'bg-gradient-logro text-bg ring-dorado/40' : 'bg-dorado-soft text-dorado ring-dorado/25',
        className,
      )}
    >
      <Trophy aria-hidden className={cn('size-4', all && 'animate-pop-in')} />
      {all ? `¡Todas las metas ${period}!` : `Metas ${period}`}
      <span className="font-display tabular-nums">
        {reached}/{total}
      </span>
    </span>
  )
}
