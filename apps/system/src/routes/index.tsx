import { createFileRoute, redirect } from '@tanstack/react-router'
import { lazy, Suspense } from 'react'
import { FullScreenLoader } from '@/components/layout/FullScreenLoader'
import { requireActiveUser } from '@/features/auth/guards'
import { ROLE_HOME } from '@/features/auth/roles'
import { env } from '@/lib/env'
import { wasLaunchedAtRoot } from '@/lib/localUser'

// `import.meta.env.DEV` es constante en el build: en producción este menú y su import desaparecen.
const DevHome = import.meta.env.DEV ? lazy(() => import('@/features/dev/components/DevHome')) : null

function showsDevMenu(): boolean {
  return import.meta.env.DEV && env.useLocalDb && wasLaunchedAtRoot()
}

/** "/" solo reparte: cada rol tiene su propio inicio. En desarrollo local, abrir "/" muestra el menú de vistas. */
export const Route = createFileRoute('/')({
  beforeLoad: async ({ context }) => {
    if (showsDevMenu()) return
    const { profile } = await requireActiveUser(context.queryClient)
    throw redirect({ to: ROLE_HOME[profile.role] })
  },
  component: DevHomeRoute,
})

function DevHomeRoute() {
  if (!DevHome) return null
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <DevHome />
    </Suspense>
  )
}
