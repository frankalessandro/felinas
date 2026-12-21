import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { IconTile, type Tone } from '@/components/brand/IconTile'
import { cn } from '@/lib/cn'

type StatTone = 'default' | 'ok' | 'warn' | 'danger' | 'rosa' | 'dorado' | 'violeta' | 'cian'

const toneToTile: Record<StatTone, Tone> = {
  default: 'neutral',
  rosa: 'rosa',
  dorado: 'ambar',
  violeta: 'violeta',
  cian: 'cian',
  ok: 'ok',
  warn: 'warn',
  danger: 'danger',
}

const goalFill: Record<StatTone, string> = {
  default: 'bg-fg-muted',
  rosa: 'bg-gradient-felinas',
  dorado: 'bg-ambar',
  violeta: 'bg-violeta',
  cian: 'bg-cian',
  ok: 'bg-ok',
  warn: 'bg-warn',
  danger: 'bg-danger',
}

interface StatGoal {
  current: number
  target: number
  /** Texto accesible y visible, ej. "18 de 24 cupos". */
  label: string
}

interface StatCardProps {
  label: string
  value: string | number
  hint?: string
  icon?: LucideIcon
  tone?: StatTone
  /** Variación textual, ej. "+12% vs. mes pasado". */
  trend?: { label: string; tone: 'ok' | 'danger' | 'neutral' }
  /** Mini gráfica (ej. `<Sparkline />`) al pie de la tarjeta. */
  chart?: ReactNode
  /** Meta del periodo: barra de progreso que se pinta dorada al cumplirse. */
  goal?: StatGoal
  /** `compact` para filas densas (tablet/móvil o paneles laterales). */
  size?: 'default' | 'compact'
  /** @deprecated Se ignora: las cifras siempre van sólidas. */
  emphasis?: 'outline' | 'solid'
  className?: string
}

/** Color de cada tono para el baño de luz de la esquina y el brillo al pasar el cursor. */
const toneColor: Record<StatTone, string> = {
  default: 'var(--color-fg-subtle)',
  rosa: 'var(--color-rosa)',
  dorado: 'var(--color-ambar)',
  violeta: 'var(--color-violeta)',
  cian: 'var(--color-cian)',
  ok: 'var(--color-ok)',
  warn: 'var(--color-warn)',
  danger: 'var(--color-danger)',
}

const trendStyle = {
  ok: 'bg-ok-soft text-ok',
  danger: 'bg-danger-soft text-danger',
  neutral: 'bg-surface-3 text-fg-muted',
} as const

export function StatCard({ label, value, hint, icon, tone = 'default', trend, chart, goal, size = 'default', className }: StatCardProps) {
  const compact = size === 'compact'
  const ratio = goal && goal.target > 0 ? Math.min(1, goal.current / goal.target) : 0
  const reached = goal ? goal.target > 0 && goal.current >= goal.target : false

  return (
    <div
      style={{ ['--stat' as string]: toneColor[tone] }}
      className={cn(
        'group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-[transform,border-color,box-shadow] duration-300 ease-[var(--ease-stage)] hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--stat)_35%,transparent)] hover:shadow-[0_16px_36px_-20px_var(--stat)]',
        'bg-[radial-gradient(130%_100%_at_0%_0%,color-mix(in_srgb,var(--stat)_24%,transparent),transparent_65%)]',
        compact ? 'gap-2.5 p-4' : 'gap-4 p-5',
        reached && 'border-dorado/30',
        className,
      )}
    >
      <div className="flex items-center gap-2.5">
        {icon && <IconTile icon={icon} tone={toneToTile[tone]} size="sm" className="transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" />}
        <p className="min-w-0 hyphens-auto text-[13px] font-medium leading-tight text-fg-muted">{label}</p>
      </div>
      <div className="flex items-end justify-between gap-3">
        <p
          className={cn(
            'font-display font-bold leading-none tracking-tight tabular-nums',
            compact ? 'text-2xl' : 'text-[2rem]',
          )}
        >
          {value}
        </p>
        {trend && (
          <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', trendStyle[trend.tone])}>{trend.label}</span>
        )}
      </div>
      {goal && (
        <div className="flex flex-col gap-1.5">
          <div
            role="meter"
            aria-label={goal.label}
            aria-valuemin={0}
            aria-valuemax={goal.target}
            aria-valuenow={goal.current}
            className="h-1.5 overflow-hidden rounded-full bg-surface-3"
          >
            <div
              className={cn('h-full rounded-full transition-[width] duration-700', reached ? 'bg-gradient-logro' : goalFill[tone])}
              style={{ width: `${ratio * 100}%` }}
            />
          </div>
          <p className={cn('text-xs', reached ? 'font-semibold text-dorado' : 'text-fg-subtle')}>
            {reached ? `¡Meta cumplida! · ${goal.label}` : goal.label}
          </p>
        </div>
      )}
      {chart && <div className="-mx-1 h-10">{chart}</div>}
      {hint && !goal && <p className="text-xs text-fg-subtle">{hint}</p>}
    </div>
  )
}
