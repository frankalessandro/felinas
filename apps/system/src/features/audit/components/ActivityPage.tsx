import { useInfiniteQuery } from '@tanstack/react-query'
import { ScrollText } from 'lucide-react'
import { AsyncContent, Button, EmptyState, PageHeader } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatters, toDateKey } from '@/lib/dates'
import { describeAuditEntry, personName, type AuditTone } from '../describe'
import { auditLogQuery } from '../queries'
import type { AuditEntry } from '../types'

const TONE_DOT: Record<AuditTone, string> = {
  rosa: 'bg-rosa',
  dorado: 'bg-dorado',
  ok: 'bg-ok',
  warn: 'bg-warn',
  danger: 'bg-danger',
  neutral: 'bg-fg-subtle',
}

interface DayGroup {
  day: string
  label: string
  entries: AuditEntry[]
}

function groupByDay(entries: AuditEntry[]): DayGroup[] {
  const groups: DayGroup[] = []
  for (const entry of entries) {
    const day = toDateKey(entry.created_at)
    const last = groups.at(-1)
    if (last?.day === day) last.entries.push(entry)
    else groups.push({ day, label: formatters.fullDate(entry.created_at), entries: [entry] })
  }
  return groups
}

function ActivityRow({ entry }: { entry: AuditEntry }) {
  const { title, detail, tone } = describeAuditEntry(entry)
  const actor = personName(entry.actor) ?? 'El sistema'
  const target = personName(entry.target)
  return (
    <li className="flex gap-3 rounded-xl bg-surface-2/60 p-3">
      <span aria-hidden className={cn('mt-1.5 size-2 shrink-0 rounded-full', TONE_DOT[tone])} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {title}
          {target && <span className="font-normal text-fg-muted"> · {target}</span>}
        </p>
        {detail && <p className="text-sm text-fg-muted">{detail}</p>}
        <p className="mt-0.5 text-xs text-fg-subtle">
          {actor} · <time dateTime={entry.created_at}>{formatters.time(entry.created_at)}</time>
        </p>
      </div>
    </li>
  )
}

/** Registro de cambios sensibles (cuentas, planes, pagos, clases canceladas). Solo lectura. */
export function ActivityPage() {
  const query = useInfiniteQuery(auditLogQuery())
  const entries = query.data?.pages.flat() ?? []

  return (
    <div className="flex animate-fade-up flex-col gap-6">
      <PageHeader
        icon={ScrollText}
        title="Actividad"
        description="Quién aprobó cuentas, cambió roles, asignó planes, registró o anuló pagos y canceló clases. Nadie puede editar ni borrar este registro."
      />

      <AsyncContent
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        isEmpty={entries.length === 0}
        empty={<EmptyState illustration="search" title="Sin actividad todavía" description="Los cambios importantes aparecerán aquí a medida que ocurran." />}
      >
        <div className="flex flex-col gap-6">
          {groupByDay(entries).map((group) => (
            <section key={group.day} aria-label={group.label} className="flex flex-col gap-2">
              <h2 className="font-display text-sm font-bold capitalize text-fg-muted">{group.label}</h2>
              <ul className="flex flex-col gap-2">
                {group.entries.map((entry) => (
                  <ActivityRow key={entry.id} entry={entry} />
                ))}
              </ul>
            </section>
          ))}
          {query.hasNextPage && (
            <Button variant="secondary" className="self-center" onClick={() => query.fetchNextPage()} aria-busy={query.isFetchingNextPage}>
              {query.isFetchingNextPage ? 'Cargando…' : 'Ver más antiguo'}
            </Button>
          )}
        </div>
      </AsyncContent>
    </div>
  )
}
