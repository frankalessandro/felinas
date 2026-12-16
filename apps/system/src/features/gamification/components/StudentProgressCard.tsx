import { Link } from '@tanstack/react-router'
import { ArrowRight, Flame, Target, Trophy } from 'lucide-react'
import { Meter } from '@/components/brand'
import { LevelProgress } from '@/components/gamification'
import { Card, SectionTitle } from '@/components/ui'
import { cn } from '@/lib/cn'
import type { StudentProgress } from '../student'
import { AchievementsGrid } from './AchievementsGrid'

function streakMessage(progress: StudentProgress): string {
  if (progress.streak === 0) return 'Toma una clase esta semana y enciende tu racha.'
  if (progress.streakSafeThisWeek) return '¡Racha asegurada esta semana! Sigue así.'
  return 'Asiste esta semana para no perder tu racha.'
}

function MonthGoal({ attended, goal }: { attended: number; goal: number | null }) {
  if (goal === null) {
    return (
      <div className="flex items-center gap-3">
        <Meter value={0} max={1} tone="dorado" size={52} label="Sin meta del mes" />
        <p className="text-xs text-fg-subtle">Con un plan activo verás aquí tu meta del mes.</p>
      </div>
    )
  }
  const reached = attended >= goal
  return (
    <div className="flex items-center gap-3">
      <Meter value={attended} max={goal} tone={reached ? 'dorado' : 'rosa'} size={52} label={`${attended} de ${goal} clases este mes`}>
        <span className="font-display text-sm font-bold tabular-nums">{attended}</span>
      </Meter>
      <div className="min-w-0">
        <p className={cn('text-sm font-semibold', reached && 'text-dorado')}>{reached ? '¡Meta del mes cumplida!' : `${attended} de ${goal} clases`}</p>
        <p className="text-xs text-fg-subtle">{reached ? 'Aprovechaste tu plan al máximo.' : 'Meta del mes según tu plan'}</p>
      </div>
    </div>
  )
}

interface StudentProgressCardProps {
  progress: StudentProgress
  /** En el inicio muestra 2 insignias; en el historial, el detalle completo va aparte. */
  showAchievements?: boolean
  className?: string
}

/** Progreso personal de la alumna: nivel, racha y meta del mes. Nunca se compara con otras. */
export function StudentProgressCard({ progress, showAchievements = true, className }: StudentProgressCardProps) {
  const unlocked = progress.achievements.filter((achievement) => achievement.unlocked).length

  return (
    <Card className={cn('flex flex-col gap-5 p-5', className)}>
      <SectionTitle
        icon={Trophy}
        tone="dorado"
        title="Tu progreso"
        description="Solo tú lo ves. Cada clase suma."
      />

      <LevelProgress
        level={progress.level.level}
        name={progress.level.name}
        current={progress.level.current}
        target={progress.level.target}
        unit="clases"
      />

      <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
        <MonthGoal attended={progress.attendedThisMonth} goal={progress.monthlyGoal} />
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className={cn(
              'grid size-[52px] shrink-0 place-items-center rounded-full ring-1 ring-inset',
              progress.streak > 0 ? 'bg-dorado-soft text-dorado ring-dorado/30' : 'bg-surface-3 text-fg-subtle ring-line-strong',
            )}
          >
            <Flame className={cn('size-6', progress.streak > 0 && 'animate-flicker')} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">
              {progress.streak} {progress.streak === 1 ? 'semana' : 'semanas'} de racha
            </p>
            <p className="text-xs text-fg-subtle">{streakMessage(progress)}</p>
          </div>
        </div>
      </div>

      {showAchievements && (
        <div className="flex flex-col gap-3 border-t border-line pt-4">
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-2 text-sm font-semibold">
              <Target className="size-4 text-dorado" aria-hidden />
              Insignias
              <span className="text-xs font-medium text-fg-subtle tabular-nums">
                {unlocked}/{progress.achievements.length}
              </span>
            </p>
            <Link
              to="/student/history"
              search={{ tab: 'achievements' }}
              className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-rosa-hover underline-offset-4 hover:underline"
            >
              Ver todas
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
          <AchievementsGrid achievements={progress.achievements} limit={2} className="sm:grid-cols-1 xl:grid-cols-2" />
        </div>
      )}
    </Card>
  )
}
