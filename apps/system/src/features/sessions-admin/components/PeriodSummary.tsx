import { Gauge, TriangleAlert, Users } from 'lucide-react'
import { Meter } from '@/components/brand'
import { OCCUPANCY_GOAL_PCT } from '@/features/gamification/admin'
import { getWeekOccupancyPct } from '@/features/dashboard/stats'
import { countAtRisk } from '@/features/dashboard/weekRisk'
import type { SessionWithDetails } from '@/features/schedule/types'

const PERCENT = 100

/** Pulso del periodo visible: clases, reservas, ocupación y en riesgo. */
export function PeriodSummary({ sessions, label, now }: { sessions: SessionWithDetails[]; label: string; now: number }) {
  const scheduled = sessions.filter((session) => session.status === 'scheduled')
  const booked = scheduled.reduce((sum, session) => sum + session.booked_count, 0)
  const occupancy = getWeekOccupancyPct(sessions)
  const atRisk = countAtRisk(sessions, now)

  return (
    <section aria-label={`Resumen de ${label}`} className="rounded-2xl border border-line/70 bg-surface/50 p-4">
      <p className="pb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-fg-subtle">Resumen de {label}</p>
      <div className="flex items-center gap-3">
        <Meter value={occupancy} max={PERCENT} tone={occupancy >= OCCUPANCY_GOAL_PCT ? 'dorado' : 'rosa'} size={56} label={`Ocupación ${occupancy}%`}>
          <span className="font-display text-xs font-bold tabular-nums">{occupancy}%</span>
        </Meter>
        <ul className="flex flex-col gap-1 text-xs text-fg-muted">
          <li className="flex items-center gap-1.5">
            <Gauge className="size-3.5 text-violeta" aria-hidden />
            <span className="font-semibold tabular-nums text-fg">{scheduled.length}</span> clases
          </li>
          <li className="flex items-center gap-1.5">
            <Users className="size-3.5 text-cian" aria-hidden />
            <span className="font-semibold tabular-nums text-fg">{booked}</span> reservas
          </li>
          <li className="flex items-center gap-1.5">
            <TriangleAlert className={atRisk > 0 ? 'size-3.5 text-warn' : 'size-3.5 text-fg-subtle'} aria-hidden />
            <span className="font-semibold tabular-nums text-fg">{atRisk}</span> en riesgo
          </li>
        </ul>
      </div>
    </section>
  )
}
