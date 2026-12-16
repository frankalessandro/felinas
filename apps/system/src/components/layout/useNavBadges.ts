import { useQuery } from '@tanstack/react-query'
import { useCurrentProfile } from '@/features/auth/hooks/useAuth'
import { pendingUsersCountQuery } from '@/features/dashboard/queries'
import type { NavBadge } from './navigation'

/** Contadores de la navegación. Solo el admin tiene alguno (cuentas por aprobar). */
export function useNavBadges(): Record<NavBadge, number> {
  const profile = useCurrentProfile()
  const pending = useQuery({ ...pendingUsersCountQuery(), enabled: profile.role === 'admin' })
  return { pendingUsers: pending.data ?? 0 }
}
