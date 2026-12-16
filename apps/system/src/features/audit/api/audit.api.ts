import { supabase } from '@/lib/supabase'
import { unwrap } from '@/lib/errors'
import type { AuditEntry } from '../types'

export const AUDIT_PAGE_SIZE = 40

const AUDIT_SELECT = `
  *,
  actor:profiles!audit_log_actor_id_fkey ( full_name, email ),
  target:profiles!audit_log_target_profile_id_fkey ( full_name, email )
` as const

/** Página del registro, de lo más reciente a lo más antiguo. `beforeId` = id de la última fila ya cargada. */
export async function listAuditLog(beforeId: number | null): Promise<AuditEntry[]> {
  let query = supabase.from('audit_log').select(AUDIT_SELECT).order('id', { ascending: false }).limit(AUDIT_PAGE_SIZE)
  if (beforeId !== null) query = query.lt('id', beforeId)
  return unwrap(await query)
}
