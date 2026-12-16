import { Flame } from 'lucide-react'
import { cn } from '@/lib/cn'

interface StreakBadgeProps {
  /** Semanas seguidas cumpliendo (asistiendo, dictando, etc.). */
  count: number
  /** Unidad en singular y plural, ej. ['semana', 'semanas']. */
  unit?: [string, string]
  /** Si la racha sigue viva esta semana; apagada se ve gris. */
  active?: boolean
  size?: 'sm' | 'md'
  className?: string
}

/** Racha con llama: dorada y animada si sigue viva, gris si se apagó. */
export function StreakBadge({ count, unit = ['semana', 'semanas'], active = count > 0, size = 'md', className }: StreakBadgeProps) {
  const label = `${count} ${count === 1 ? unit[0] : unit[1]}`
  return (
    <span
      aria-label={`Racha de ${label}${active ? '' : ', apagada'}`}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-display font-bold tabular-nums ring-1 ring-inset',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm',
        active ? 'bg-dorado-soft text-dorado ring-dorado/30' : 'bg-surface-3 text-fg-subtle ring-line-strong',
        className,
      )}
    >
      <Flame aria-hidden className={cn(size === 'sm' ? 'size-3.5' : 'size-4', active && 'animate-flicker fill-dorado/40')} />
      {label}
    </span>
  )
}
