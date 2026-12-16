import { useState } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { CalendarDays, CalendarPlus, EllipsisVertical, RefreshCw } from 'lucide-react'
import { CalendarView, useEffectiveCalendarView, type CalendarEvent } from '@/components/calendar'
import { AsyncContent, Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, IconButton, PageHeader } from '@/components/ui'
import { toCalendarEvent } from '@/features/schedule/mappers'
import { resolveCalendarSearch } from '@/features/schedule/calendarSearch'
import { useCalendarSessions } from '@/features/schedule/hooks/useCalendarSessions'
import type { SessionWithDetails } from '@/features/schedule/types'
import { toDateKey } from '@/lib/dates'
import { ActiveFilterChips } from './ActiveFilterChips'
import { AgendaFilterPanel } from './AgendaFilterPanel'
import { GenerateWeeksDialog } from './GenerateWeeksDialog'
import { PeriodSummary } from './PeriodSummary'
import { SessionDetailDialog } from './SessionDetailDialog'
import { SessionFormDialog } from './SessionFormDialog'

const route = getRouteApi('/_app/admin/agenda')

type FormState = { mode: 'create'; initialStart?: Date } | { mode: 'edit'; session: SessionWithDetails }

function toEvent(session: SessionWithDetails): CalendarEvent {
  return toCalendarEvent(session, session.kind === 'private' ? { badge: { label: 'Personalizada', tone: 'dorado' } } : {})
}

export function AgendaPage() {
  const search = route.useSearch()
  const { teacher, type, session: selectedId } = search
  const navigate = route.useNavigate()
  const [formState, setFormState] = useState<FormState | null>(null)
  const [generateOpen, setGenerateOpen] = useState(false)
  const [promptAddFor, setPromptAddFor] = useState<string | null>(null)

  const { view, date } = resolveCalendarSearch(search)
  const effectiveView = useEffectiveCalendarView(view)
  const sessions = useCalendarSessions(effectiveView, date, { teacherId: teacher, classTypeId: type })
  const [now] = useState(() => Date.now())
  const activeFilters = Number(Boolean(teacher)) + Number(Boolean(type))

  function updateSearch(next: Partial<typeof search>) {
    void navigate({ search: (prev) => ({ ...prev, ...next }), replace: true })
  }

  function handleSaved(saved: SessionWithDetails) {
    if (formState?.mode !== 'create') return
    // Una personalizada sin alumna no sirve: abrimos el detalle con el selector listo.
    if (saved.kind === 'private') setPromptAddFor(saved.id)
    updateSearch({ session: saved.id })
  }

  function closeDetail() {
    setPromptAddFor(null)
    updateSearch({ session: undefined })
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={CalendarDays}
        title="Agenda"
        description="Toca una clase para ver su lista. En la semana, toca un hueco vacío para crear una."
        className="max-md:hidden"
      />
      <h1 className="sr-only md:hidden">Agenda</h1>

      <AsyncContent isLoading={sessions.isLoading} error={sessions.error} onRetry={() => void sessions.refetch()}>
        <CalendarView
          view={view}
          onViewChange={(next) => updateSearch({ view: next })}
          date={date}
          onDateChange={(next) => updateSearch({ date: toDateKey(next), session: undefined })}
          events={(sessions.data ?? []).map(toEvent)}
          onEventClick={(event) => updateSearch({ session: event.id })}
          onSlotClick={(date) => setFormState({ mode: 'create', initialStart: date })}
          filters={<AgendaFilterPanel teacherId={teacher} classTypeId={type} onChange={(next) => updateSearch({ teacher: next.teacherId, type: next.classTypeId })} />}
          activeFilters={activeFilters}
          filterSummary={<ActiveFilterChips teacherId={teacher} classTypeId={type} onChange={(next) => updateSearch({ teacher: next.teacherId, type: next.classTypeId })} />}
          aside={<PeriodSummary sessions={sessions.data ?? []} label={effectiveView === 'week' ? 'la semana' : 'el mes'} now={now} />}
          actions={
            <>
              <Button onClick={() => setFormState({ mode: 'create' })} className="max-md:size-11 max-md:px-0" aria-label="Nueva clase">
                <CalendarPlus className="size-4" aria-hidden />
                <span className="max-md:sr-only">Nueva clase</span>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <IconButton aria-label="Más opciones" variant="secondary">
                    <EllipsisVertical className="size-5" aria-hidden />
                  </IconButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onSelect={() => setGenerateOpen(true)}>
                    <RefreshCw className="size-4" aria-hidden />
                    Generar semanas desde los horarios
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          }
        />
      </AsyncContent>

      {selectedId && (
        <SessionDetailDialog
          key={selectedId}
          sessionId={selectedId}
          promptAddStudent={promptAddFor === selectedId}
          onClose={closeDetail}
          onEdit={(session) => setFormState({ mode: 'edit', session })}
        />
      )}
      <SessionFormDialog
        open={formState !== null}
        onOpenChange={(open) => !open && setFormState(null)}
        session={formState?.mode === 'edit' ? formState.session : null}
        initialStart={formState?.mode === 'create' ? formState.initialStart : undefined}
        onSaved={handleSaved}
      />
      <GenerateWeeksDialog open={generateOpen} onOpenChange={setGenerateOpen} />
    </div>
  )
}
