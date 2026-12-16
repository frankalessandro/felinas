import { Link } from '@tanstack/react-router'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Tooltip } from '@/components/ui'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { cn } from '@/lib/cn'
import { Logo } from '../Logo'
import { useNavStore } from '../navStore'
import { groupBySection, NAV_SECTION_LABEL, type NavItem } from '../navigation'
import { useNavBadges } from '../useNavBadges'
import { NavLinkItem } from './NavLinkItem'
import { UserMenu } from './UserMenu'

const DESKTOP_QUERY = '(min-width: 1024px)'

/**
 * Barra lateral desde tablet. En tablet va siempre compacta (solo iconos); en escritorio se
 * expande o se colapsa a gusto y la preferencia se recuerda.
 */
export function SideRail({ items }: { items: NavItem[] }) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const collapsed = useNavStore((state) => state.collapsed)
  const toggleCollapsed = useNavStore((state) => state.toggleCollapsed)
  const badges = useNavBadges()
  const compact = !isDesktop || collapsed
  const groups = groupBySection(items)
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose

  const toggle = isDesktop && (
    <Tooltip content={collapsed ? 'Expandir menú' : 'Colapsar menú'} side="right">
      <button
        type="button"
        onClick={toggleCollapsed}
        aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
        aria-expanded={!collapsed}
        className="grid size-9 shrink-0 place-items-center rounded-lg text-fg-subtle transition hover:bg-surface-2 hover:text-fg"
      >
        <ToggleIcon className="size-[18px]" aria-hidden />
      </button>
    </Tooltip>
  )

  return (
    <aside
      className={cn(
        'sticky top-0 z-20 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface/60 backdrop-blur-xl transition-[width] duration-200 motion-reduce:transition-none md:flex',
        compact ? 'w-[76px]' : 'w-64',
      )}
    >
      <div className={cn('flex h-16 shrink-0 items-center', compact ? 'justify-center' : 'justify-between pl-5 pr-3')}>
        <Link to="/" aria-label="Inicio">
          <Logo showWordmark={!compact} />
        </Link>
        {!compact && toggle}
      </div>

      <nav aria-label="Principal" className={cn('hide-scrollbar flex flex-1 flex-col overflow-y-auto py-3', compact ? 'gap-1 px-3' : 'gap-5 px-3')}>
        {groups.map((group, index) => (
          <div key={group.section} className="flex flex-col gap-1">
            {groups.length > 1 &&
              (compact ? (
                index > 0 && <span aria-hidden className="mx-auto my-2 h-px w-8 bg-line" />
              ) : (
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-fg-subtle">{NAV_SECTION_LABEL[group.section]}</p>
              ))}
            {group.items.map((item) => (
              <NavLinkItem key={item.to} item={item} compact={compact} count={item.badge ? badges[item.badge] : 0} />
            ))}
          </div>
        ))}
      </nav>

      <div className={cn('flex shrink-0 flex-col gap-2 border-t border-line p-3', compact && 'items-center')}>
        {compact && toggle}
        <UserMenu compact={compact} />
      </div>
    </aside>
  )
}
