import { addDays } from 'date-fns'
import type { SessionWithDetails } from '@/features/schedule/types'
import { fromDateKey, getBusinessWeekStart, toAcademyTime, toDateKey } from '@/lib/dates'
import { OCCUPANCY_GOAL_PCT } from './admin'

/**
 * Gamificación del profe: solo reconocimiento (CLAUDE.md §4), derivado de sus clases dictadas y
 * sus notas de seguimiento. No se compara con otros profes.
 */

/** Meta del mes de notas de seguimiento: una por semana. Es un empujón, no una obligación. */
export const NOTES_GOAL_PER_MONTH = 4

export type TeacherAchievementId = 'first-class' | 'full-house' | 'mentor' | 'steady-8' | 'fifty' | 'crowd-100'

export interface TeacherAchievement {
  id: TeacherAchievementId
  title: string
  description: string
  current: number
  target: number
  unlocked: boolean
}

const RULES: { id: TeacherAchievementId; title: string; description: string; target: number }[] = [
  { id: 'first-class', title: 'Primera función', description: 'Dictaste tu primera clase', target: 1 },
  { id: 'full-house', title: 'Casa llena', description: 'Una clase con todos los cupos reservados', target: 1 },
  { id: 'mentor', title: 'Mentora', description: '10 notas de seguimiento escritas', target: 10 },
  { id: 'steady-8', title: 'Constancia', description: '8 semanas seguidas dictando', target: 8 },
  { id: 'fifty', title: 'Escenario propio', description: '50 clases dictadas', target: 50 },
  { id: 'crowd-100', title: 'Convocatoria', description: '100 reservas en tus clases', target: 100 },
]

export interface TeacherGoal {
  id: 'occupancy' | 'notes'
  current: number
  target: number
  reached: boolean
}

export interface TeacherProgress {
  taughtTotal: number
  taughtThisMonth: number
  /** Ocupación de sus clases grupales del mes (dictadas y por dictar), 0–100; null sin clases. */
  monthOccupancyPct: number | null
  notesThisMonth: number
  goals: TeacherGoal[]
  achievements: TeacherAchievement[]
}

function monthKey(date: Date | string): string {
  return toDateKey(toAcademyTime(date)).slice(0, 7)
}

function isTaught(session: SessionWithDetails, now: Date): boolean {
  return session.status === 'scheduled' && new Date(session.ends_at) <= now
}

function getBestWeekRun(sessions: SessionWithDetails[]): number {
  const weeks = [...new Set(sessions.map((session) => toDateKey(getBusinessWeekStart(new Date(session.starts_at)))))].sort()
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

function getOccupancyPct(sessions: SessionWithDetails[]): number | null {
  const group = sessions.filter((session) => session.status === 'scheduled' && session.kind !== 'private')
  const capacity = group.reduce((sum, session) => sum + session.capacity, 0)
  if (capacity === 0) return null
  return Math.round((group.reduce((sum, session) => sum + session.booked_count, 0) / capacity) * 100)
}

function goal(id: TeacherGoal['id'], current: number, target: number): TeacherGoal {
  return { id, current, target, reached: current >= target }
}

/**
 * @param sessions todas sus clases hasta fin de mes (pasadas y las que faltan del mes).
 * @param noteDates fecha de creación de cada nota que escribió.
 */
export function getTeacherProgress(sessions: SessionWithDetails[], noteDates: string[], now: Date): TeacherProgress {
  const thisMonth = monthKey(now)
  const taught = sessions.filter((session) => isTaught(session, now))
  const monthOccupancyPct = getOccupancyPct(sessions.filter((session) => monthKey(session.starts_at) === thisMonth))
  const notesThisMonth = noteDates.filter((date) => monthKey(date) === thisMonth).length

  const measures: Record<TeacherAchievementId, number> = {
    'first-class': taught.length,
    fifty: taught.length,
    'full-house': taught.filter((session) => session.capacity > 0 && session.booked_count >= session.capacity).length,
    mentor: noteDates.length,
    'steady-8': getBestWeekRun(taught),
    'crowd-100': taught.reduce((sum, session) => sum + session.booked_count, 0),
  }

  const achievements = RULES.map((rule) => {
    const current = Math.min(measures[rule.id], rule.target)
    return { ...rule, current, unlocked: current >= rule.target }
  }).sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || b.current / b.target - a.current / a.target)

  const goals: TeacherGoal[] = [goal('notes', notesThisMonth, NOTES_GOAL_PER_MONTH)]
  if (monthOccupancyPct !== null) goals.unshift(goal('occupancy', monthOccupancyPct, OCCUPANCY_GOAL_PCT))

  return {
    taughtTotal: taught.length,
    taughtThisMonth: taught.filter((session) => monthKey(session.starts_at) === thisMonth).length,
    monthOccupancyPct,
    notesThisMonth,
    goals,
    achievements,
  }
}
