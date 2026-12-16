import * as DialogPrimitive from '@radix-ui/react-dialog'
import { Link } from '@tanstack/react-router'
import { LogOut, X } from 'lucide-react'
import { Avatar } from '@/components/ui'
import { useCurrentProfile, useSignOut } from '@/features/auth/hooks/useAuth'
import { ROLE_LABEL } from '@/features/auth/roles'
import { groupBySection, NAV_SECTION_LABEL, type NavItem } from '../navigation'
import { useNavBadges } from '../useNavBadges'

interface FullMenuProps {
  items: NavItem[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

function MenuTile({ item, count, onNavigate }: { item: NavItem; count: number; onNavigate: () => void }) {
  const Icon = item.icon
  return (
    <li>
      <Link
        to={item.to}
        onClick={onNavigate}
        activeOptions={{ exact: item.exact ?? false }}
        aria-label={count > 0 ? `${item.label} (${count} pendientes)` : undefined}
        className="group relative flex min-h-[5.5rem] flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-surface-2/60 px-2 text-center text-xs font-semibold text-fg-muted transition active:scale-[.97] data-[status=active]:border-rosa/40 data-[status=active]:bg-rosa-soft data-[status=active]:text-fg"
      >
        <span className="grid size-10 place-items-center rounded-xl bg-surface-3 text-fg transition group-data-[status=active]:bg-rosa group-data-[status=active]:text-white">
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="leading-tight">{item.label}</span>
        {count > 0 && (
          <span aria-hidden className="absolute right-2 top-2 grid min-w-5 place-items-center rounded-full bg-rosa px-1.5 text-[11px] font-bold leading-5 text-white tabular-nums">
            {count}
          </span>
        )}
      </Link>
    </li>
  )
}

/** Menú completo de móvil: hoja inferior con todas las secciones en mosaicos, la usuaria y salir. */
export function FullMenu({ items, open, onOpenChange }: FullMenuProps) {
  const profile = useCurrentProfile()
  const signOut = useSignOut()
  const badges = useNavBadges()
  const groups = groupBySection(items)
  const name = profile.full_name ?? profile.email ?? 'Felina'
  const close = () => onOpenChange(false)

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm data-[state=open]:animate-fade-up" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 z-[70] flex max-h-[88dvh] flex-col rounded-t-3xl border border-line-strong bg-surface pb-[max(1rem,env(safe-area-inset-bottom))] shadow-card outline-none data-[state=open]:animate-slide-up">
          <span aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line-strong" />
          <div className="flex items-center gap-3 px-5 pb-3 pt-4">
            <Avatar name={name} src={profile.avatar_url ?? undefined} size="md" className="ring-2 ring-rosa/30" />
            <div className="min-w-0 flex-1">
              <DialogPrimitive.Title className="truncate font-display text-base font-bold">{name}</DialogPrimitive.Title>
              <DialogPrimitive.Description className="truncate text-xs text-fg-subtle">{ROLE_LABEL[profile.role]}</DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close aria-label="Cerrar menú" className="grid size-11 shrink-0 place-items-center rounded-xl text-fg-muted hover:bg-surface-2 hover:text-fg">
              <X className="size-5" aria-hidden />
            </DialogPrimitive.Close>
          </div>

          <nav aria-label="Menú completo" className="flex flex-col gap-5 overflow-y-auto px-5 py-2">
            {groups.map((group) => (
              <div key={group.section} className="flex flex-col gap-2">
                {groups.length > 1 && (
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-fg-subtle">{NAV_SECTION_LABEL[group.section]}</p>
                )}
                <ul className="grid grid-cols-3 gap-2">
                  {group.items.map((item) => (
                    <MenuTile key={item.to} item={item} count={item.badge ? badges[item.badge] : 0} onNavigate={close} />
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => signOut.mutate()}
            disabled={signOut.isPending}
            className="mx-5 mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line text-sm font-semibold text-fg-muted transition hover:border-danger/40 hover:text-danger disabled:opacity-50"
          >
            <LogOut className="size-4" aria-hidden />
            Cerrar sesión
          </button>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
