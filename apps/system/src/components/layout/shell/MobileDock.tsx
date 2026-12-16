import { useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { LayoutGrid } from 'lucide-react'
import { cn } from '@/lib/cn'
import { getDockItems, type NavItem } from '../navigation'
import { useNavBadges } from '../useNavBadges'
import { FullMenu } from './FullMenu'

const dockItemClass =
  'group relative flex h-14 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium text-fg-subtle transition-colors'

function DockLink({ item }: { item: NavItem }) {
  const Icon = item.icon
  return (
    <li className="flex-1">
      <Link
        to={item.to}
        activeOptions={{ exact: item.exact ?? false }}
        className={cn(dockItemClass, 'data-[status=active]:font-semibold data-[status=active]:text-fg')}
      >
        <span aria-hidden className="absolute top-0 h-0.5 w-6 rounded-full bg-rosa opacity-0 transition-opacity group-data-[status=active]:opacity-100" />
        <Icon className="size-5 group-data-[status=active]:text-rosa-hover" aria-hidden />
        <span>{item.label}</span>
      </Link>
    </li>
  )
}

/**
 * Dock flotante de móvil: dos ítems, la acción estrella del rol elevada al centro, un ítem y "Más",
 * que abre el menú completo (todas las secciones, perfil y cerrar sesión).
 */
export function MobileDock({ items }: { items: NavItem[] }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { left, primary, right } = getDockItems(items)
  const docked = new Set([...left, ...right, primary].filter(Boolean))
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  // "Más" queda activo si la pantalla actual vive solo dentro del menú.
  const inMenu = items.some((item) => !docked.has(item) && pathname.startsWith(String(item.to)) && !item.exact)
  const badges = useNavBadges()
  const menuCount = items.filter((item) => !docked.has(item) && item.badge).reduce((sum, item) => sum + (item.badge ? badges[item.badge] : 0), 0)
  const PrimaryIcon = primary?.icon

  return (
    <>
      <nav aria-label="Principal" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 md:hidden">
        <ul className="mx-auto flex max-w-md items-center rounded-2xl border border-line bg-surface/90 px-2 shadow-[0_16px_40px_-12px_#000] backdrop-blur-xl">
          {left.map((item) => (
            <DockLink key={item.to} item={item} />
          ))}
          {primary && PrimaryIcon && (
            <li className="flex-1">
              <Link
                to={primary.to}
                activeOptions={{ exact: primary.exact ?? false }}
                aria-label={primary.label}
                className="group mx-auto -mt-6 grid size-14 place-items-center rounded-2xl bg-gradient-felinas text-white shadow-[0_10px_24px_-8px_#ea1a62] ring-4 ring-bg transition-transform active:scale-95"
              >
                <PrimaryIcon className="size-6" aria-hidden />
              </Link>
            </li>
          )}
          {right.map((item) => (
            <DockLink key={item.to} item={item} />
          ))}
          <li className="flex-1">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-haspopup="dialog"
              aria-label={menuCount > 0 ? `Más (${menuCount} pendientes)` : 'Más'}
              className={cn(dockItemClass, inMenu && 'font-semibold text-fg')}
            >
              {inMenu && <span aria-hidden className="absolute top-0 h-0.5 w-6 rounded-full bg-rosa" />}
              <span className="relative">
                <LayoutGrid className={cn('size-5', inMenu && 'text-rosa-hover')} aria-hidden />
                {menuCount > 0 && <span aria-hidden className="absolute -right-1 -top-1 size-2.5 rounded-full bg-rosa ring-2 ring-surface" />}
              </span>
              <span>Más</span>
            </button>
          </li>
        </ul>
      </nav>
      <FullMenu items={items} open={menuOpen} onOpenChange={setMenuOpen} />
    </>
  )
}
