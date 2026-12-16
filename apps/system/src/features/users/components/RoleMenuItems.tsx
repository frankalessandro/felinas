import { GraduationCap, ShieldCheck, UserRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui'
import { ASSIGNABLE_ROLES, ROLE_LABELS } from '../constants'
import type { UserRole } from '../types'

const ROLE_ICONS: Record<UserRole, LucideIcon> = {
  student: UserRound,
  teacher: GraduationCap,
  admin: ShieldCheck,
}

interface RoleMenuItemsProps {
  /** Rol actual: se omite de la lista al cambiar de rol. */
  exclude?: UserRole
  /** Solo la super admin da el rol admin; al resto le aparece bloqueado (la base también lo rechaza). */
  canGrantAdmin: boolean
  onSelect: (role: UserRole) => void
}

export function RoleMenuItems({ exclude, canGrantAdmin, onSelect }: RoleMenuItemsProps) {
  return (
    <>
      {ASSIGNABLE_ROLES.filter((role) => role !== exclude).map((role) => {
        const Icon = ROLE_ICONS[role]
        const locked = role === 'admin' && !canGrantAdmin
        return (
          <DropdownMenuItem key={role} tone={role === 'admin' ? 'danger' : 'default'} disabled={locked} onSelect={() => onSelect(role)}>
            <Icon className="size-4" aria-hidden /> {ROLE_LABELS[role]}
            {locked && <span className="ml-auto pl-3 text-xs text-fg-subtle">solo la super admin</span>}
          </DropdownMenuItem>
        )
      })}
    </>
  )
}
