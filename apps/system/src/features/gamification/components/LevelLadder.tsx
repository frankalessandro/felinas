import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'
import { LEVELS } from '../student'

/** Todos los niveles con el actual resaltado: explica cómo se sube, sin sorpresas. */
export function LevelLadder({ currentLevel, totalAttended }: { currentLevel: number; totalAttended: number }) {
  return (
    <ol aria-label="Niveles" className="flex flex-col gap-1.5">
      {LEVELS.map((entry) => {
        const done = entry.level < currentLevel
        const current = entry.level === currentLevel
        return (
          <li
            key={entry.level}
            aria-current={current ? 'step' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3 py-2.5',
              current ? 'bg-dorado-soft ring-1 ring-inset ring-dorado/30' : done ? 'text-fg-muted' : 'text-fg-subtle',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'grid size-8 shrink-0 place-items-center rounded-lg font-display text-sm font-black',
                current ? 'bg-gradient-logro text-bg' : done ? 'bg-surface-3 text-dorado' : 'bg-surface-2 text-fg-subtle',
              )}
            >
              {done ? <Check className="size-4" /> : entry.level}
            </span>
            <span className={cn('flex-1 text-sm', current ? 'font-bold text-fg' : 'font-medium')}>{entry.name}</span>
            <span className="text-xs tabular-nums">
              {current ? `Tú · ${totalAttended} clases` : entry.from === 0 ? 'Inicio' : `${entry.from} clases`}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
