import { useQuery } from '@tanstack/react-query'
import { endOfMonth, startOfMonth, subMonths } from 'date-fns'
import { Gauge, TicketCheck, UsersRound, Wallet } from 'lucide-react'
import { GoalsChip } from '@/components/gamification'
import { PageHeader, StatCard } from '@/components/ui'
import { useCurrentProfile } from '@/features/auth/hooks/useAuth'
import { BirthdaysCard } from '@/features/birthdays/components/BirthdaysCard'
import { firstName } from '@/features/birthdays/lib'
import { findGoal, getAdminGoals, OCCUPANCY_GOAL_PCT } from '@/features/gamification/admin'
import { sessionsQuery } from '@/features/schedule/queries'
import { currentMonthKey } from '@/features/subscriptions/months'
import { subscriptionsOverviewQuery } from '@/features/subscriptions/queries'
import { academyNow, academyToday, formatters, getWeekRange, getWeekStart, toDateKey } from '@/lib/dates'
import { formatCOP } from '@/lib/money'
import { getCurrentMonthRange } from '../month'
import { collectedQuery, outstandingBalanceQuery, pendingUsersCountQuery } from '../queries'
import { countBookings, getWeekOccupancyPct } from '../stats'
import { countAtRisk } from '../weekRisk'
import { AlertsPanel } from './AlertsPanel'
import { PendingApprovals } from './PendingApprovals'
import { TodayCard } from './TodayCard'
import { WeekClasses } from './WeekClasses'

const NOON = 12
const EVENING = 19
const PERCENT = 100

function getGreeting(): string {
  const hour = academyNow().getHours()
  if (hour < NOON) return 'Buenos días,'
  if (hour < EVENING) return 'Buenas tardes,'
  return 'Buenas noches,'
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function getPreviousMonthRange(): { from: string; to: string } {
  const previous = subMonths(academyToday(), 1)
  return { from: toDateKey(startOfMonth(previous)), to: toDateKey(endOfMonth(previous)) }
}

function getCollectedTrend(current: number | undefined, previous: number | undefined) {
  if (current === undefined || previous === undefined || previous <= 0) return undefined
  const change = Math.round(((current - previous) / previous) * PERCENT)
  if (change === 0) return { label: 'Igual que el mes pasado', tone: 'neutral' as const }
  return { label: `${change > 0 ? '+' : ''}${change}% vs. mes pasado`, tone: change > 0 ? ('ok' as const) : ('danger' as const) }
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}

/**
 * Portada del admin, de lo urgente a lo informativo: aprobaciones pendientes → metas del mes →
 * hoy (pieza principal) → lo que queda de la semana, con a quién escribirle al lado.
 */
export function DashboardPage() {
  const profile = useCurrentProfile()
  const week = useQuery(sessionsQuery(getWeekRange(getWeekStart(new Date()))))
  const pending = useQuery(pendingUsersCountQuery())
  const collected = useQuery(collectedQuery(getCurrentMonthRange()))
  const previousCollected = useQuery(collectedQuery(getPreviousMonthRange()))
  const outstanding = useQuery(outstandingBalanceQuery())
  const overview = useQuery(subscriptionsOverviewQuery(currentMonthKey()))

  const weekSessions = week.data ?? []
  // "En riesgo" respecto del momento en que se trajeron las clases, para que el render sea puro.
  const atRisk = countAtRisk(weekSessions, week.dataUpdatedAt)
  const occupancyPct = week.data ? getWeekOccupancyPct(weekSessions) : undefined
  const withPlan = overview.data?.filter((row) => row.studentPlanId !== null).length

  const goals = getAdminGoals({
    occupancyPct,
    collected: collected.data,
    outstanding: outstanding.data?.total,
    studentsWithPlan: withPlan,
    activeStudents: overview.data?.length,
  })
  const occupancyGoal = findGoal(goals, 'occupancy')
  const collectionGoal = findGoal(goals, 'collection')
  const coverageGoal = findGoal(goals, 'coverage')

  return (
    <div className="flex flex-col gap-6">
      <div className="relative isolate">
        <span aria-hidden className="pointer-events-none absolute -left-10 -top-16 -z-10 h-56 w-2/3 rounded-full bg-gradient-felinas opacity-[0.12] blur-3xl" />
        <PageHeader
          eyebrow={capitalize(formatters.fullDate(academyToday()))}
          title={getGreeting()}
          accent={firstName(profile.full_name, 'equipo')}
          description="Así va el mes en la academia."
          actions={<GoalsChip reached={goals.filter((entry) => entry.reached).length} total={goals.length} />}
        />
      </div>

      <PendingApprovals count={pending.data ?? 0} />

      <section aria-label="Metas y resumen del mes" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Ocupación"
          icon={Gauge}
          tone="violeta"
          size="compact"
          value={occupancyPct === undefined ? '—' : `${occupancyPct}%`}
          goal={occupancyGoal && { current: occupancyGoal.current, target: occupancyGoal.target, label: `Semana · meta ${OCCUPANCY_GOAL_PCT}% · ${countBookings(weekSessions)} reservas` }}
          hint={week.isError ? 'No se pudo cargar' : undefined}
        />
        <StatCard
          label="Cobrado"
          icon={Wallet}
          tone="dorado"
          size="compact"
          value={collected.data === undefined ? '—' : formatCOP(collected.data)}
          trend={getCollectedTrend(collected.data, previousCollected.data)}
          goal={
            collectionGoal &&
            outstanding.data && {
              current: collectionGoal.current,
              target: collectionGoal.target,
              label: collectionGoal.reached ? 'Sin saldos pendientes' : `Faltan ${formatCOP(outstanding.data.total)} de ${plural(outstanding.data.students, 'alumna', 'alumnas')}`,
            }
          }
          hint={collected.isError ? 'No se pudo cargar' : outstanding.data?.total === 0 && collected.data === 0 ? 'Aún sin pagos ni saldos' : undefined}
        />
        <StatCard
          label="Con plan"
          icon={UsersRound}
          tone="ok"
          size="compact"
          value={withPlan === undefined ? '—' : `${withPlan}/${overview.data?.length ?? 0}`}
          goal={coverageGoal && { current: coverageGoal.current, target: coverageGoal.target, label: `Meta: todas con plan` }}
          hint={overview.isError ? 'No se pudo cargar' : undefined}
        />
        <StatCard
          label="En riesgo"
          icon={TicketCheck}
          tone={atRisk > 0 ? 'warn' : 'ok'}
          size="compact"
          value={week.data ? atRisk : '—'}
          hint={week.isError ? 'No se pudo cargar' : atRisk > 0 ? 'Clases que no llegan al mínimo' : 'Todas llegan al mínimo'}
        />
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <TodayCard sessions={week.data} isLoading={week.isLoading} error={week.error} onRetry={() => void week.refetch()} />
          <WeekClasses sessions={week.data} isLoading={week.isLoading} error={week.error} onRetry={() => void week.refetch()} />
        </div>
        <div className="flex flex-col gap-6 lg:col-span-4">
          <AlertsPanel />
          <BirthdaysCard />
        </div>
      </div>
    </div>
  )
}
