import { Award, Info, Layers3 } from 'lucide-react'
import { AsyncContent, Card, SectionTitle, Skeleton } from '@/components/ui'
import { useMinuteClock } from '@/features/bookings/hooks/useMinuteClock'
import { useStudentProgress } from '../hooks/useStudentProgress'
import { AchievementsGrid } from './AchievementsGrid'
import { LevelLadder } from './LevelLadder'
import { StudentProgressCard } from './StudentProgressCard'

/** Pestaña "Logros" del historial: progreso, todas las insignias y cómo se sube de nivel. */
export function AchievementsTab() {
  const now = useMinuteClock()
  const { progress, isPending, error, refetch } = useStudentProgress(now)
  const unlocked = progress.achievements.filter((achievement) => achievement.unlocked).length

  return (
    <AsyncContent
      isLoading={isPending}
      error={error}
      onRetry={() => void refetch()}
      loading={
        <div className="grid gap-5 lg:grid-cols-12">
          <Skeleton className="h-72 lg:col-span-7" />
          <Skeleton className="h-72 lg:col-span-5" />
        </div>
      }
    >
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-12 lg:items-start">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <StudentProgressCard progress={progress} showAchievements={false} />
          <Card className="flex flex-col gap-4 p-5">
            <SectionTitle
              icon={Award}
              tone="dorado"
              title="Insignias"
              description="Se desbloquean solas cuando la academia marca tu asistencia."
              aside={
                <span className="font-display text-sm font-bold tabular-nums text-dorado">
                  {unlocked}/{progress.achievements.length}
                </span>
              }
            />
            <AchievementsGrid achievements={progress.achievements} />
          </Card>
        </div>
        <Card variant="muted" className="flex flex-col gap-4 p-5 lg:col-span-5">
          <SectionTitle icon={Layers3} tone="neutral" title="Niveles" description="Subes con cada clase a la que asistes." />
          <LevelLadder currentLevel={progress.level.level} totalAttended={progress.totalAttended} />
          <p className="flex items-start gap-2 text-xs text-fg-subtle">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            Tu progreso es solo tuyo: nadie más lo ve y no se compara con otras alumnas.
          </p>
        </Card>
      </div>
    </AsyncContent>
  )
}
