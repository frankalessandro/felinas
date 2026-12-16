/**
 * Metas del mes del admin: solo reconocimiento (CLAUDE.md §4). Salen de datos que ya existen;
 * no cambian nada de la operación.
 */

/** Ocupación sana de una clase grupal: el mismo umbral que `CapacityBar` usa para "casi lleno". */
export const OCCUPANCY_GOAL_PCT = 70

export type AdminGoalId = 'occupancy' | 'collection' | 'coverage'

export interface AdminGoal {
  id: AdminGoalId
  current: number
  target: number
  reached: boolean
}

interface AdminGoalInput {
  /** Ocupación de las clases grupales de la semana, 0–100. */
  occupancyPct: number | undefined
  collected: number | undefined
  outstanding: number | undefined
  studentsWithPlan: number | undefined
  activeStudents: number | undefined
}

function goal(id: AdminGoalId, current: number, target: number): AdminGoal {
  return { id, current, target, reached: target > 0 && current >= target }
}

/** Metas con datos disponibles; las que aún cargan no aparecen (no cuentan como incumplidas). */
export function getAdminGoals(input: AdminGoalInput): AdminGoal[] {
  const goals: AdminGoal[] = []
  if (input.occupancyPct !== undefined) goals.push(goal('occupancy', input.occupancyPct, OCCUPANCY_GOAL_PCT))
  if (input.collected !== undefined && input.outstanding !== undefined) {
    const billed = input.collected + input.outstanding
    if (billed > 0) goals.push(goal('collection', input.collected, billed))
  }
  if (input.studentsWithPlan !== undefined && input.activeStudents) {
    goals.push(goal('coverage', input.studentsWithPlan, input.activeStudents))
  }
  return goals
}

export function findGoal(goals: AdminGoal[], id: AdminGoalId): AdminGoal | undefined {
  return goals.find((entry) => entry.id === id)
}
