import { getMethodLabel } from '@/features/payments/constants'
import type { PaymentMethod } from '@/features/payments/types'
import { ROLE_LABELS, STATUS_LABELS } from '@/features/users/constants'
import type { UserRole, UserStatus } from '@/features/users/types'
import { formatters } from '@/lib/dates'
import { formatCOP } from '@/lib/money'
import type { Json } from '@/types/database'
import type { AuditEntry } from './types'

export type AuditTone = 'rosa' | 'dorado' | 'ok' | 'warn' | 'danger' | 'neutral'

export interface AuditDescription {
  title: string
  detail: string | null
  tone: AuditTone
}

type Details = Record<string, Json | undefined>

function asDetails(details: Json): Details {
  return details !== null && typeof details === 'object' && !Array.isArray(details) ? details : {}
}

function text(details: Details, key: string): string | null {
  const value = details[key]
  return typeof value === 'string' && value !== '' ? value : null
}

function money(details: Details, key: string): string | null {
  const value = details[key]
  return typeof value === 'number' ? formatCOP(value) : null
}

const roleLabel = (role: string | null) => (role ? (ROLE_LABELS[role as UserRole] ?? role) : '—')
const statusLabel = (status: string | null) => (status ? (STATUS_LABELS[status as UserStatus]?.label ?? status) : '—')
const join = (...parts: (string | null)[]) => parts.filter(Boolean).join(' · ') || null

/** Texto en español de cada acción que registran los triggers de 20261119000002_audit_log. */
export function describeAuditEntry(entry: AuditEntry): AuditDescription {
  const d = asDetails(entry.details)
  switch (entry.action) {
    case 'user.approved':
      return { title: 'Aprobó una cuenta', detail: `Como ${roleLabel(text(d, 'role')).toLowerCase()}`, tone: 'ok' }
    case 'user.role_changed':
      return { title: 'Cambió el rol', detail: `${roleLabel(text(d, 'from'))} → ${roleLabel(text(d, 'to'))}`, tone: 'rosa' }
    case 'user.status_changed':
      return { title: 'Cambió el estado de la cuenta', detail: `${statusLabel(text(d, 'from'))} → ${statusLabel(text(d, 'to'))}`, tone: 'warn' }
    case 'user.deleted':
      return { title: 'Eliminó una cuenta', detail: null, tone: 'danger' }
    case 'payment.registered':
      return {
        title: 'Registró un pago',
        detail: join(money(d, 'amount'), text(d, 'method') ? getMethodLabel(text(d, 'method') as PaymentMethod) : null),
        tone: 'ok',
      }
    case 'payment.voided':
      return { title: 'Anuló un pago', detail: join(money(d, 'amount'), text(d, 'reason')), tone: 'danger' }
    case 'plan.assigned':
      return { title: 'Asignó un plan', detail: join(text(d, 'plan'), money(d, 'price')), tone: 'dorado' }
    case 'plan.frozen':
      return { title: 'Congeló un plan', detail: text(d, 'plan'), tone: 'neutral' }
    case 'plan.unfrozen':
      return { title: 'Descongeló un plan', detail: join(text(d, 'plan'), typeof d.days === 'number' ? `+${d.days} días` : null), tone: 'neutral' }
    case 'plan.cancelled':
      return { title: 'Canceló un plan', detail: text(d, 'plan'), tone: 'danger' }
    case 'plan.price_changed':
      return { title: 'Cambió el valor de un plan', detail: join(text(d, 'plan'), `${money(d, 'from') ?? '—'} → ${money(d, 'to') ?? '—'}`), tone: 'warn' }
    case 'session.cancelled': {
      const startsAt = text(d, 'starts_at')
      return {
        title: 'Canceló una clase',
        detail: join(text(d, 'class'), startsAt ? `${formatters.dayMonth(startsAt)}, ${formatters.time(startsAt)}` : null, text(d, 'reason')),
        tone: 'danger',
      }
    }
    default:
      return { title: entry.action, detail: null, tone: 'neutral' }
  }
}

export function personName(person: AuditEntry['actor']): string | null {
  return person ? (person.full_name ?? person.email) : null
}
