import { useMyAttendanceHistory } from '@/features/bookings/hooks/useBookingQueries'
import { useStudentPlans } from '@/features/student-plan/hooks/useStudentPlans'
import { getActivePlans } from '@/features/student-plan/plans'
import { getStudentProgress } from '../student'

/** Progreso de la alumna en sesión: nivel, racha, insignias y meta del mes. */
export function useStudentProgress(now: Date) {
  const history = useMyAttendanceHistory()
  const plans = useStudentPlans()
  return {
    progress: getStudentProgress(history.data ?? [], getActivePlans(plans.data ?? []), now),
    isPending: history.isPending || plans.isPending,
    error: history.error ?? plans.error,
    refetch: () => Promise.all([history.refetch(), plans.refetch()]),
  }
}
