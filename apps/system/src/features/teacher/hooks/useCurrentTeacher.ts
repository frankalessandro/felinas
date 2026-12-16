import { useQuery } from '@tanstack/react-query'
import { useCurrentProfile } from '@/features/auth/hooks/useAuth'
import { currentTeacherQuery } from '../queries'

/** Ficha de profe vinculada a la cuenta actual (`null` si administración aún no la vinculó). */
export function useCurrentTeacher() {
  const profile = useCurrentProfile()
  return useQuery(currentTeacherQuery(profile.id))
}
