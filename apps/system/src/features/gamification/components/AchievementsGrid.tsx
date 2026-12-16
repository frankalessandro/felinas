import type { LucideIcon } from 'lucide-react'
import { AchievementBadge } from '@/components/gamification'
import { cn } from '@/lib/cn'
import type { Achievement } from '../student'
import { ACHIEVEMENT_ICON } from './achievementIcons'

interface AchievementItem<Id extends string> {
  id: Id
  title: string
  description: string
  current: number
  target: number
  unlocked: boolean
}

interface AchievementsGridProps<Id extends string> {
  achievements: AchievementItem<Id>[]
  /** Icono por insignia. Por defecto, los de la alumna. */
  icons?: Record<Id, LucideIcon>
  /** Cuántas mostrar (las desbloqueadas y las más cercanas van primero). */
  limit?: number
  className?: string
}

export function AchievementsGrid<Id extends string = Achievement['id']>({ achievements, icons, limit, className }: AchievementsGridProps<Id>) {
  const iconFor = (id: Id): LucideIcon => (icons ? icons[id] : ACHIEVEMENT_ICON[id as unknown as Achievement['id']])
  const visible = limit ? achievements.slice(0, limit) : achievements
  return (
    <ul aria-label="Insignias" className={cn('grid gap-2.5 sm:grid-cols-2', className)}>
      {visible.map((achievement) => (
        <AchievementBadge
          key={achievement.id}
          icon={iconFor(achievement.id)}
          title={achievement.title}
          description={achievement.description}
          unlocked={achievement.unlocked}
          progress={{ current: achievement.current, target: achievement.target }}
        />
      ))}
    </ul>
  )
}
