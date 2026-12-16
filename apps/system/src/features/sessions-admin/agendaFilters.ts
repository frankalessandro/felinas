import type { SessionFormOptions } from './types'

export interface AgendaFilterValue {
  teacherId?: string
  classTypeId?: string
}

export interface ActiveAgendaFilter {
  key: keyof AgendaFilterValue
  label: string
  color?: string
}

/** Filtros activos con su nombre legible, en el orden en que se leen ("Hip Hop con Mae"). */
export function getActiveAgendaFilters(value: AgendaFilterValue, options: SessionFormOptions | undefined): ActiveAgendaFilter[] {
  const active: ActiveAgendaFilter[] = []
  const type = options?.classTypes.find((entry) => entry.id === value.classTypeId)
  const teacher = options?.teachers.find((entry) => entry.id === value.teacherId)
  if (value.classTypeId) active.push({ key: 'classTypeId', label: type?.name ?? 'Estilo', color: type?.color })
  if (value.teacherId) active.push({ key: 'teacherId', label: teacher?.full_name ?? 'Profe' })
  return active
}

/** Qué se está viendo, en palabras. Null si no hay filtros (se ve todo). */
export function describeAgendaFilters(value: AgendaFilterValue, options: SessionFormOptions | undefined): string | null {
  const active = getActiveAgendaFilters(value, options)
  const type = active.find((entry) => entry.key === 'classTypeId')
  const teacher = active.find((entry) => entry.key === 'teacherId')
  if (type && teacher) return `Viendo solo ${type.label} con ${teacher.label}.`
  if (type) return `Viendo solo clases de ${type.label}.`
  if (teacher) return `Viendo solo las clases de ${teacher.label}.`
  return null
}
