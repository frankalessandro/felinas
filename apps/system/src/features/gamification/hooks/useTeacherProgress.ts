import { useQuery } from '@tanstack/react-query'
import { endOfMonth } from 'date-fns'
import { useCurrentProfile } from '@/features/auth/hooks/useAuth'
import { sessionsQuery } from '@/features/schedule/queries'
import { myNoteDatesQuery } from '@/features/teacher/queries'
import { academyToday } from '@/lib/dates'
import { getTeacherProgress } from '../teacher'

/** Desde cuándo se cuenta su historia: antes de esto el sistema no existía. */
const HISTORY_FROM = '2026-01-01T00:00:00-05:00'

/** Progreso del profe en sesión: metas del mes e insignias, desde sus clases y notas. */
export function useTeacherProgress(teacherId: string, now: Date) {
  const profile = useCurrentProfile()
  const to = endOfMonth(academyToday()).toISOString()
  const sessions = useQuery(sessionsQuery({ from: HISTORY_FROM, to, teacherId }))
  const notes = useQuery(myNoteDatesQuery(profile.id))
  return {
    progress: getTeacherProgress(sessions.data ?? [], notes.data ?? [], now),
    isPending: sessions.isPending || notes.isPending,
    error: sessions.error ?? notes.error,
    refetch: () => Promise.all([sessions.refetch(), notes.refetch()]),
  }
}
