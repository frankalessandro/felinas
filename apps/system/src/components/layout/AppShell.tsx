import type { ReactNode } from 'react'
import { useCurrentProfile } from '@/features/auth/hooks/useAuth'
import { NAVIGATION } from './navigation'
import { MobileDock } from './shell/MobileDock'
import { RouteProgress } from './shell/RouteProgress'
import { SideRail } from './shell/SideRail'
import { TopBar } from './shell/TopBar'

/** Luces de color que flotan despacio detrás de todo: dan vida sin competir con el contenido. */
function AmbientLights() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      <span className="ambient-blob -right-[10%] -top-[18%] size-[38rem] bg-rosa/[0.2] animate-[drift-a_22s_ease-in-out_infinite]" />
      <span className="ambient-blob -left-[12%] top-[35%] size-[34rem] bg-violeta/[0.16] animate-[drift-b_26s_ease-in-out_infinite]" />
      <span className="ambient-blob -bottom-[20%] right-[20%] size-[30rem] bg-cian/[0.1] animate-[drift-a_30s_ease-in-out_infinite_reverse]" />
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const profile = useCurrentProfile()
  const items = NAVIGATION[profile.role]

  return (
    <div className="relative flex min-h-dvh bg-bg">
      <RouteProgress />
      <AmbientLights />
      <SideRail items={items} />
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="page-stagger mx-auto w-full max-w-[88rem] flex-1 px-4 pb-32 pt-5 [view-transition-name:page] sm:px-6 md:pb-12 md:pt-7 lg:px-8 xl:px-12">
          {children}
        </main>
      </div>
      <MobileDock items={items} />
    </div>
  )
}
