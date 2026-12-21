import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight, CalendarPlus, ListChecks, TicketCheck } from 'lucide-react'
import { StreakBadge } from '@/components/gamification'
import { AsyncContent, EmptyState, PageHeader, SectionTitle, Skeleton, buttonVariants } from '@/components/ui'
import { useCurrentProfile } from '@/features/auth/hooks/useAuth'
import { StudentProgressCard } from '@/features/gamification/components/StudentProgressCard'
import { getStudentProgress } from '@/features/gamification/student'
import { NoPlanBanner } from '@/features/student-plan/components/NoPlanBanner'
import { PlanAlertBanner } from '@/features/student-plan/components/PlanAlertBanner'
import { PlanFrozenBanner } from '@/features/student-plan/components/PlanFrozenBanner'
import { PlanSummaryCard } from '@/features/student-plan/components/PlanSummaryCard'
import { useStudentPlans } from '@/features/student-plan/hooks/useStudentPlans'
import { getActivePlans, getPlanAlerts } from '@/features/student-plan/plans'
import { formatters, toAcademyTime } from '@/lib/dates'
import { getQuotaUsage } from '../quota'
import { countReservedByPlan } from '../eligibility'
import { useMyAttendanceHistory, useMyPlanBookings, useMyUpcomingBookings } from '../hooks/useBookingQueries'
import { useMinuteClock } from '../hooks/useMinuteClock'
import type { BookingWithSession } from '../types'
import { CancelBookingDialog, type CancelTarget } from './CancelBookingDialog'
import { NextClassCard } from './NextClassCard'
import { UpcomingBookingsList } from './UpcomingBookingsList'

const NOON = 12
const EVENING = 19

function getGreeting(now: Date): string {
  const hour = toAcademyTime(now).getHours()
  if (hour < NOON) return 'Buenos días,'
  if (hour < EVENING) return 'Buenas tardes,'
  return 'Buenas noches,'
}

function getFirstName(fullName: string | null, email: string | null): string {
  const name = fullName?.trim().split(/\s+/)[0]
  return name || email?.split('@')[0] || 'Alumna'
}

function toCancelTarget(booking: BookingWithSession): CancelTarget {
  return {
    bookingId: booking.id,
    title: booking.session.title ?? booking.session.class_type?.name ?? 'Clase',
    startsAt: booking.session.starts_at,
    isWaitlist: booking.status === 'waitlist',
  }
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function HomeSkeleton() {
  return (
    <>
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-12">
        <Skeleton className="h-60 rounded-3xl lg:col-span-7" />
        <Skeleton className="h-80 lg:col-span-5" />
      </div>
    </>
  )
}

export function StudentHomeScreen() {
  const profile = useCurrentProfile()
  const now = useMinuteClock()
  const plansQuery = useStudentPlans()
  const upcomingQuery = useMyUpcomingBookings()
  const planBookings = useMyPlanBookings()
  const historyQuery = useMyAttendanceHistory()
  const [cancelTarget, setCancelTarget] = useState<CancelTarget | null>(null)

  const plans = plansQuery.data ?? []
  const upcoming = upcomingQuery.data ?? []
  const activePlans = getActivePlans(plans)
  const alerts = activePlans.flatMap(getPlanAlerts)
  const reservedByPlan = countReservedByPlan(upcoming)

  const nextClass = upcoming.find((booking) => booking.status === 'booked')
  const otherBookings = upcoming.filter((booking) => booking.id !== nextClass?.id)
  const isLoading = plansQuery.isPending || upcomingQuery.isPending || planBookings.isPending
  const error = plansQuery.error ?? upcomingQuery.error ?? planBookings.error

  const hasBanners = alerts.length > 0 || activePlans.some((plan) => plan.isFrozen)
  const progress = getStudentProgress(historyQuery.data ?? [], activePlans, now)

  return (
    <div className="flex animate-fade-up flex-col gap-6">
      <div className="relative isolate">
        <div aria-hidden className="absolute -left-10 -top-16 -z-10 size-64 rounded-full bg-rosa/15 blur-[90px]" />
        <PageHeader
          title={getGreeting(now)}
          accent={getFirstName(profile.full_name, profile.email)}
          description={capitalize(formatters.fullDate(now))}
          actions={
            <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
              {!historyQuery.isPending && (
                <StreakBadge count={progress.streak} active={progress.streak > 0 && progress.streakSafeThisWeek} className="shrink-0" />
              )}
              <Link to="/student/book" className={buttonVariants({ size: 'lg', className: 'flex-1 sm:flex-none' })}>
                <CalendarPlus className="size-5" aria-hidden />
                Reservar clase
              </Link>
            </div>
          }
        />
      </div>

      <AsyncContent isLoading={isLoading} error={error} onRetry={() => void Promise.all([plansQuery.refetch(), upcomingQuery.refetch(), planBookings.refetch()])} loading={<HomeSkeleton />}>
        {hasBanners && (
          <div className="flex flex-col gap-3">
            {activePlans.filter((plan) => plan.isFrozen).map((plan) => (
              <PlanFrozenBanner key={plan.id} plan={plan} />
            ))}
            {alerts.map((alert) => (
              <PlanAlertBanner key={alert.id} alert={alert} />
            ))}
          </div>
        )}

        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-12 lg:items-start">
          <div className="order-1 lg:col-span-7 lg:col-start-1 lg:row-start-1">
            {nextClass ? (
              <NextClassCard booking={nextClass} now={now} onCancel={(booking) => setCancelTarget(toCancelTarget(booking))} />
            ) : (
              <EmptyState
                illustration="ticket"
                title="Aún no tienes clases reservadas"
                description="Reserva tu próxima clase y asegura tu cupo antes de que se llene."
                action={
                  <Link to="/student/book" className={buttonVariants({ variant: 'outline' })}>
                    Ver clases disponibles
                  </Link>
                }
              />
            )}
          </div>

          <StudentProgressCard progress={progress} className="order-2 lg:col-span-5 lg:col-start-8 lg:row-span-3 lg:row-start-1" />

          <section aria-labelledby="plan-heading" className="order-3 flex flex-col gap-3 lg:col-span-7 lg:col-start-1 lg:row-start-2">
            <SectionTitle
              id="plan-heading"
              icon={TicketCheck}
              tone="rosa"
              title="Tu plan"
              aside={
                <Link to="/student/plan" className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-rosa-hover underline-offset-4 hover:underline">
                  Ver detalle
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              }
            />
            {activePlans.length === 0 ? (
              <NoPlanBanner />
            ) : (
              activePlans.map((plan) => (
                <PlanSummaryCard
                  key={plan.id}
                  plan={plan}
                  reserved={reservedByPlan.get(plan.id) ?? 0}
                  quotaUsage={getQuotaUsage(plan, planBookings.bookings, now)}
                />
              ))
            )}
          </section>

          {otherBookings.length > 0 && (
            <section aria-labelledby="upcoming-heading" className="order-4 flex flex-col gap-3 lg:col-span-7 lg:col-start-1 lg:row-start-3">
              <SectionTitle id="upcoming-heading" icon={ListChecks} tone="violeta" title="Tus próximas reservas" description={`${otherBookings.length} más en camino`} />
              <UpcomingBookingsList bookings={otherBookings} onCancel={(booking) => setCancelTarget(toCancelTarget(booking))} />
            </section>
          )}
        </div>
      </AsyncContent>

      <CancelBookingDialog target={cancelTarget} onClose={() => setCancelTarget(null)} />
    </div>
  )
}
