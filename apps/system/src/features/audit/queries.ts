import { infiniteQueryOptions } from '@tanstack/react-query'
import { AUDIT_PAGE_SIZE, listAuditLog } from './api/audit.api'

export const auditKeys = {
  all: ['audit-log'] as const,
}

export const auditLogQuery = () =>
  infiniteQueryOptions({
    queryKey: auditKeys.all,
    queryFn: ({ pageParam }) => listAuditLog(pageParam),
    initialPageParam: null as number | null,
    getNextPageParam: (lastPage) => (lastPage.length < AUDIT_PAGE_SIZE ? undefined : (lastPage.at(-1)?.id ?? undefined)),
  })
