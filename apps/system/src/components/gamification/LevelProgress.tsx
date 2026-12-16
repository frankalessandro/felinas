import { cn } from '@/lib/cn'

interface LevelProgressProps {
  level: number
  /** Nombre del nivel, ej. "Cachorra", "Pantera". */
  name: string
  /** Avance dentro del nivel actual. */
  current: number
  /** Lo que se necesita para el siguiente nivel; null si es el nivel máximo. */
  target: number | null
  /** Unidad de avance, ej. "clases". */
  unit: string
  className?: string
}

/** Nivel con su barra de avance hacia el siguiente. */
export function LevelProgress({ level, name, current, target, unit, className }: LevelProgressProps) {
  const maxed = target === null
  const ratio = maxed ? 1 : target > 0 ? Math.min(1, current / target) : 0
  const remaining = maxed ? 0 : Math.max(0, target - current)

  return (
    <div className={cn('flex items-center gap-4', className)}>
      <div
        aria-hidden
        className="relative grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-logro font-display text-xl font-black text-bg shadow-[0_8px_24px_-10px_var(--color-dorado)]"
      >
        {level}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate font-display text-base font-bold">
            <span className="sr-only">Nivel {level}: </span>
            {name}
          </p>
          <p className="shrink-0 text-xs text-fg-subtle tabular-nums">
            {maxed ? 'Nivel máximo' : `${current}/${target} ${unit}`}
          </p>
        </div>
        <div
          role="meter"
          aria-label={maxed ? 'Nivel máximo alcanzado' : `${current} de ${target} ${unit} para el siguiente nivel`}
          aria-valuemin={0}
          aria-valuemax={target ?? 1}
          aria-valuenow={maxed ? 1 : current}
          className="h-2 overflow-hidden rounded-full bg-surface-3"
        >
          <div className="h-full rounded-full bg-gradient-logro transition-[width] duration-700" style={{ width: `${ratio * 100}%` }} />
        </div>
        {!maxed && (
          <p className="text-xs text-fg-muted">
            Te {remaining === 1 ? 'falta' : 'faltan'} <span className="font-semibold text-fg">{remaining} {unit}</span> para subir de nivel
          </p>
        )}
      </div>
    </div>
  )
}
