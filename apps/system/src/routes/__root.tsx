import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { lazy, Suspense } from 'react'
import { useAuthListener } from '@/features/auth/hooks/useAuthListener'
import { LocalUserSwitcher } from '@/features/dev/components/LocalUserSwitcher'

// Diferido: sileo + motion no bloquean la primera pantalla (ver src/lib/toast.ts).
const Toaster = lazy(() => import('sileo').then((module) => ({ default: module.Toaster })))

interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
})

function RootLayout() {
  useAuthListener()
  return (
    <>
      <Outlet />
      <LocalUserSwitcher />
      <Suspense fallback={null}>
        <Toaster position="top-center" theme="dark" />
      </Suspense>
    </>
  )
}
