import { useNavigate } from '@tanstack/react-router'
import { ChevronsUpDown, LogOut, UserRound } from 'lucide-react'
import { Avatar, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui'
import { useCurrentProfile, useSignOut } from '@/features/auth/hooks/useAuth'
import { ROLE_LABEL } from '@/features/auth/roles'
import { cn } from '@/lib/cn'

/** Tarjeta de la usuaria al pie de la barra: abre un menú con perfil (alumna) y cerrar sesión. */
export function UserMenu({ compact = false }: { compact?: boolean }) {
  const profile = useCurrentProfile()
  const signOut = useSignOut()
  const navigate = useNavigate()
  const name = profile.full_name ?? profile.email ?? 'Felina'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Menú de ${name}`}
        className={cn(
          'flex min-h-12 items-center gap-3 rounded-xl text-left transition hover:bg-surface-2 data-[state=open]:bg-surface-2',
          compact ? 'size-12 justify-center' : 'w-full px-2',
        )}
      >
        <Avatar name={name} src={profile.avatar_url ?? undefined} size="md" className="ring-2 ring-rosa/30" />
        {!compact && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{name}</span>
              <span className="block truncate text-xs text-fg-subtle">{ROLE_LABEL[profile.role]}</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-fg-subtle" aria-hidden />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side={compact ? 'right' : 'top'} align={compact ? 'end' : 'start'} className="w-60">
        <DropdownMenuLabel className="normal-case tracking-normal">
          <span className="block truncate text-sm font-semibold text-fg">{name}</span>
          <span className="block truncate text-xs font-normal text-fg-subtle">{profile.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {profile.role === 'student' && (
          <DropdownMenuItem onSelect={() => void navigate({ to: '/student/profile' })}>
            <UserRound className="size-4" aria-hidden />
            Mi perfil
          </DropdownMenuItem>
        )}
        <DropdownMenuItem tone="danger" disabled={signOut.isPending} onSelect={() => signOut.mutate()}>
          <LogOut className="size-4" aria-hidden />
          Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
