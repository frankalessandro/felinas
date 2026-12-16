import type { Tables } from '@/types/database'

type PersonRef = Pick<Tables<'profiles'>, 'full_name' | 'email'>

/** Una fila del registro con el nombre de quien hizo el cambio y de la persona afectada. */
export interface AuditEntry extends Tables<'audit_log'> {
  actor: PersonRef | null
  target: PersonRef | null
}
