import { addDays } from 'date-fns'
import { getWeeklyStreak, isAttended } from '@/features/bookings/history'
import type { BookingWithSession } from '@/features/bookings/types'
import type { StudentPlan } from '@/features/student-plan/types'
import { fromDateKey, getBusinessWeekStart, toAcademyTime, toDateKey } from '@/lib/dates'

/**
 * Gamificación de la alumna: solo reconocimiento, derivado de su asistencia (CLAUDE.md §4).
 * Nada de esto cambia el plan, el cobro ni se compara con otras alumnas.
 */

export interface Level {
  level: number
  name: string
  /** Clases asistidas desde las que se alcanza. */
  from: number
}

const FIRST_LEVEL: Level = { level: 1, name: 'Cachorra', from: 0 }

export const LEVELS: readonly Level[] = [
  FIRST_LEVEL,
  { level: 2, name: 'Curiosa', from: 5 },
  { level: 3, name: 'Felina', from: 15 },
  { level: 4, name: 'Fiera', from: 30 },
  { level: 5, name: 'Pantera', from: 60 },
  { level: 6, name: 'Leyenda', from: 100 },
]

export interface LevelStatus {
  level: number
  name: string
  /** Clases dentro del nivel actual. */
  current: number
  /** Clases que pide el nivel actual para pasar al siguiente; null en el máximo. */
  target: number | null
  nextName: string | null
}

export function getLevelStatus(totalAttended: number): LevelStatus {
  const index = Math.max(0, LEVELS.findLastIndex((entry) => totalAttended >= entry.from))
  const current = LEVELS[index] ?? FIRST_LEVEL
  const next = LEVELS[index + 1]
  return {
    level: current.level,
    name: current.name,
    current: totalAttended - current.from,
    target: next ? next.from - current.from : null,
    nextName: next?.name ?? null,
  }
}

function weekKey(iso: string): string {
  return toDateKey(getBusinessWeekStart(new Date(iso)))
}

function monthKey(iso: string | Date): string {
  return toDateKey(toAcademyTime(iso)).slice(0, 7)
}

/** La racha más larga de semanas seguidas con al menos una clase asistida. */
export function getBestWeeklyStreak(attended: BookingWithSession[]): number {
  const weeks = [...new Set(attended.map((booking) => weekKey(booking.session.starts_at)))].sort()
  let best = 0
  let run = 0
  let previous: string | null = null
  for (const week of weeks) {
    const expected = previous ? toDateKey(getBusinessWeekStart(addDays(fromDateKey(previous), 7))) : null
    run = expected === week ? run + 1 : 1
    best = Math.max(best, run)
    previous = week
  }
  return best
}

function getBestMonthCount(attended: BookingWithSession[]): number {
  const counts = new Map<string, number>()
  for (const booking of attended) {
    const key = monthKey(booking.session.starts_at)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return Math.max(0, ...counts.values())
}

function countStyles(attended: BookingWithSession[]): number {
  return new Set(attended.map((booking) => booking.session.class_type_id).filter(Boolean)).size
}

export type AchievementId = 'first-class' | 'ten-classes' | 'twenty-five' | 'streak-4' | 'explorer' | 'full-month'

export interface Achievement {
  id: AchievementId
  title: string
  description: string
  current: number
  target: number
  unlocked: boolean
}

const ACHIEVEMENT_RULES: { id: AchievementId; title: string; description: string; target: number }[] = [
  { id: 'first-class', title: 'Primer paso', description: 'Tomaste tu primera clase', target: 1 },
  { id: 'ten-classes', title: 'Constante', description: '10 clases tomadas', target: 10 },
  { id: 'streak-4', title: 'Racha de fuego', description: '4 semanas seguidas bailando', target: 4 },
  { id: 'explorer', title: 'Exploradora', description: 'Bailaste 3 estilos distintos', target: 3 },
  { id: 'full-month', title: 'Mes a tope', description: '8 clases en un mismo mes', target: 8 },
  { id: 'twenty-five', title: 'Imparable', description: '25 clases tomadas', target: 25 },
]

export interface StudentProgress {
  totalAttended: number
  attendedThisMonth: number
  streak: number
  bestStreak: number
  /** Ya asistió esta semana: la racha está asegurada. Si no, está en juego. */
  streakSafeThisWeek: boolean
  level: LevelStatus
  achievements: Achievement[]
  /** Meta del mes según su plan grupal (null si no tiene plan que la defina). */
  monthlyGoal: number | null
}

/** Clases que su plan le permite en el mes: paquete = total; mensualidad = límite semanal × 4. */
export function getMonthlyGoal(activePlans: StudentPlan[]): number | null {
  const WEEKS_PER_MONTH = 4
  let total = 0
  for (const plan of activePlans) {
    if (plan.isPrivate) continue
    if (plan.classesTotal) total += plan.classesTotal
    else if (plan.weeklyLimit) total += plan.weeklyLimit * WEEKS_PER_MONTH
  }
  return total > 0 ? total : null
}

export function getStudentProgress(history: BookingWithSession[], activePlans: StudentPlan[], now: Date): StudentProgress {
  const attended = history.filter(isAttended)
  const thisMonth = monthKey(now)
  const thisWeek = toDateKey(getBusinessWeekStart(now))
  const streak = getWeeklyStreak(attended, now)

  const measures: Record<AchievementId, number> = {
    'first-class': attended.length,
    'ten-classes': attended.length,
    'twenty-five': attended.length,
    'streak-4': getBestWeeklyStreak(attended),
    explorer: countStyles(attended),
    'full-month': getBestMonthCount(attended),
  }

  const achievements = ACHIEVEMENT_RULES.map((rule) => {
    const current = Math.min(measures[rule.id], rule.target)
    return { ...rule, current, unlocked: current >= rule.target }
  })

  return {
    totalAttended: attended.length,
    attendedThisMonth: attended.filter((booking) => monthKey(booking.session.starts_at) === thisMonth).length,
    streak,
    bestStreak: Math.max(streak, measures['streak-4']),
    streakSafeThisWeek: attended.some((booking) => weekKey(booking.session.starts_at) === thisWeek),
    level: getLevelStatus(attended.length),
    // Desbloqueadas primero; entre las bloqueadas, la más cercana arriba.
    achievements: achievements.sort(
      (a, b) => Number(b.unlocked) - Number(a.unlocked) || b.current / b.target - a.current / a.target,
    ),
    monthlyGoal: getMonthlyGoal(activePlans),
  }
}
