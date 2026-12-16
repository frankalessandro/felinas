import { createFileRoute, redirect } from '@tanstack/react-router'
import { requireActiveUser } from '@/features/auth/guards'
import { ROLE_HOME } from '@/features/auth/roles'

/** "/" solo reparte: cada rol tiene su propio inicio. */
export const Route = createFileRoute('/')({
  beforeLoad: async ({ context }) => {
    const { profile } = await requireActiveUser(context.queryClient)
    throw redirect({ to: ROLE_HOME[profile.role] })
  },
})
