import { createFileRoute } from '@tanstack/react-router'
import { ActivityPage } from '@/features/audit/components/ActivityPage'
import { auditLogQuery } from '@/features/audit/queries'

export const Route = createFileRoute('/_app/admin/activity')({
  loader: ({ context }) => context.queryClient.ensureInfiniteQueryData(auditLogQuery()),
  component: ActivityPage,
})
