import { Lock, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

interface AchievementBadgeProps {
  icon: LucideIcon
  title: string
  description: string
  unlocked: boolean
  /** Avance hacia la insignia mientras está bloqueada, ej. { current: 7, target: 10 }. */
  progress?: { current: number; target: number }
  className?: string
}

/** Insignia: dorada al desbloquearse; bloqueada muestra cuánto falta. */
export function AchievementBadge({ icon: Icon, title, description, unlocked, progress, className }: AchievementBadgeProps) {
  const ratio = progress && progress.target > 0 ? Math.min(1, progress.current / progress.target) : 0
  return (
    <li
      className={cn(
        'flex items-center gap-3 rounded-2xl border p-3 transition-colors',
        unlocked ? 'border-dorado/25 bg-dorado-soft/40' : 'border-line bg-surface-2/40',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'relative grid size-11 shrink-0 place-items-center rounded-xl',
          unlocked ? 'animate-pop-in bg-gradient-logro text-bg shadow-[0_6px_18px_-8px_var(--color-dorado)]' : 'bg-surface-3 text-fg-subtle',
        )}
      >
        <Icon className="size-5" strokeWidth={2.2} />
        {!unlocked && (
          <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-surface ring-2 ring-surface">
            <Lock className="size-3" />
          </span>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn('truncate text-sm font-semibold', unlocked ? 'text-fg' : 'text-fg-muted')}>
          {title}
          <span className="sr-only">{unlocked ? ' (desbloqueada)' : ' (bloqueada)'}</span>
        </p>
        <p className="truncate text-xs text-fg-subtle">{description}</p>
        {!unlocked && progress && (
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-3">
              <div className="h-full rounded-full bg-dorado/70" style={{ width: `${ratio * 100}%` }} />
            </div>
            <span className="text-[11px] tabular-nums text-fg-subtle">
              {progress.current}/{progress.target}
            </span>
          </div>
        )}
      </div>
    </li>
  )
}
