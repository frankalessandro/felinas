import { useRouterState } from '@tanstack/react-router'

/** Línea fina arriba mientras se carga la siguiente pantalla. */
export function RouteProgress() {
  const loading = useRouterState({ select: (state) => state.status === 'pending' })
  if (!loading) return null
  return (
    <div role="progressbar" aria-label="Cargando" className="fixed inset-x-0 top-0 z-[90] h-0.5 overflow-hidden">
      <div className="h-full w-full origin-left animate-route-progress bg-gradient-to-r from-transparent via-rosa-hover to-transparent" />
    </div>
  )
}
