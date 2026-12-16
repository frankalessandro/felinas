import { Gauge, NotebookPen, Trophy, type LucideIcon } from 'lucide-react'
import { IconTile } from '@/components/brand/IconTile'
import { Card, SectionTitle } from '@/components/ui'
import { cn } from '@/lib/cn'
import { NOTES_GOAL_PER_MONTH, type TeacherGoal, type TeacherProgress } from '../teacher'
import { OCCUPANCY_GOAL_PCT } from '../admin'
import { AchievementsGrid } from './AchievementsGrid'
import { TEACHER_ACHIEVEMENT_ICON } from './achievementIcons'

const GOAL_COPY: Record<TeacherGoal['id'], { icon: LucideIcon; title: string; value: (goal: TeacherGoal) => string; hint: string }> = {
  occupancy: {
    icon: Gauge,
    title: 'Ocupación de tus clases',
    value: (goal) => `${goal.current}%`,
    hint: `Meta ${OCCUPANCY_GOAL_PCT}% de cupos reservados en el mes`,
  },
  notes: {
    icon: NotebookPen,
    title: 'Notas de seguimiento',
    value: (goal) => `${goal.current}/${goal.target}`,
    hint: `Meta ${NOTES_GOAL_PER_MONTH} en el mes, una por semana`,
  },
}

function GoalRow({ goal }: { goal: TeacherGoal }) {
  const copy = GOAL_COPY[goal.id]
  const ratio = goal.target > 0 ? Math.min(1, goal.current / goal.target) : 0
  return (
    <li className="flex items-center gap-3">
      <IconTile icon={copy.icon} tone={goal.reached ? 'dorado' : 'violeta'} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate text-sm font-semibold">{copy.title}</p>
          <p className="font-display text-sm font-bold tabular-nums">{copy.value(goal)}</p>
        </div>
        <div
          role="progressbar"
          aria-label={copy.title}
          aria-valuenow={goal.current}
          aria-valuemin={0}
          aria-valuemax={goal.target}
          className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3"
        >
          <div className={cn('h-full rounded-full transition-[width]', goal.reached ? 'bg-gradient-logro' : 'bg-violeta')} style={{ width: `${ratio * 100}%` }} />
        </div>
        <p className={cn('mt-1 text-xs', goal.reached ? 'font-semibold text-dorado' : 'text-fg-subtle')}>{goal.reached ? '¡Meta cumplida!' : copy.hint}</p>
      </div>
    </li>
  )
}

/** Metas del mes del profe y sus insignias. Solo su progreso, nunca comparado con otros profes. */
export function TeacherProgressCard({ progress, className }: { progress: TeacherProgress; className?: string }) {
  const unlocked = progress.achievements.filter((achievement) => achievement.unlocked).length
  return (
    <div className={cn('flex flex-col gap-6', className)}>
      <Card className="flex flex-col gap-5 p-5">
        <SectionTitle
          icon={Trophy}
          tone="dorado"
          title="Tu mes"
          description={`${progress.taughtThisMonth} ${progress.taughtThisMonth === 1 ? 'clase dictada' : 'clases dictadas'} · ${progress.taughtTotal} en total`}
        />
        <ul className="flex flex-col gap-4">
          {progress.goals.map((goal) => (
            <GoalRow key={goal.id} goal={goal} />
          ))}
        </ul>
      </Card>

      <Card className="flex flex-col gap-4 p-5">
        <SectionTitle
          title="Tus insignias"
          description="Se ganan dictando y acompañando a tus alumnas."
          aside={
            <span className="rounded-full bg-dorado-soft px-2.5 py-1 font-display text-sm font-bold tabular-nums text-dorado">
              {unlocked}/{progress.achievements.length}
            </span>
          }
        />
        <AchievementsGrid achievements={progress.achievements} icons={TEACHER_ACHIEVEMENT_ICON} className="sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2" />
      </Card>
    </div>
  )
}
