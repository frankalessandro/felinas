import { useEffect, useRef, useState, type FocusEvent, type MouseEvent } from 'react'
import { Link } from '@tanstack/react-router'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { FelinasWordmark } from '@/components/brand/FelinasLogo'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { cn } from '@/lib/cn'
import { Logo } from '../Logo'
import { useNavStore } from '../navStore'
import { groupBySection, NAV_SECTION_LABEL, type NavItem } from '../navigation'
import { useNavBadges } from '../useNavBadges'
import { NavLinkItem } from './NavLinkItem'
import { UserMenu } from './UserMenu'

const DESKTOP_QUERY = '(min-width: 1024px)'
/** Solo con mouse o trackpad: en pantallas táctiles no hay hover. */
const HOVER_QUERY = '(hover: hover) and (pointer: fine)'
/** Pausa antes de abrir, para que pasar el cursor de largo no la despliegue. */
const OPEN_DELAY_MS = 120
const CLOSE_DELAY_MS = 200

/** Se desvanece al compactar; el ancho del panel la recorta, así nada cambia de lugar. */
const fadeClass = 'transition-opacity duration-150 motion-reduce:transition-none'

/**
 * Barra lateral desde tablet. En tablet va compacta (solo iconos); en escritorio se fija abierta
 * o cerrada y la preferencia se recuerda. Compacta, se abre al pasar el cursor (o al llegar con
 * el teclado) por encima del contenido, sin moverlo.
 *
 * Los iconos ocupan la misma posición abierta o cerrada: si se movieran, la opción que se está
 * apuntando se escaparía del cursor.
 */
export function SideRail({ items }: { items: NavItem[] }) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const canHover = useMediaQuery(HOVER_QUERY)
  const collapsed = useNavStore((state) => state.collapsed)
  const toggleCollapsed = useNavStore((state) => state.toggleCollapsed)
  const badges = useNavBadges()
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const docked = !isDesktop || collapsed
  const peeking = docked && ((canHover && hovered) || focused || menuOpen)
  const compact = docked && !peeking
  const groups = groupBySection(items)
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose
  const toggleLabel = collapsed ? 'Dejar el menú abierto' : 'Colapsar menú'

  const scheduleHover = (open: boolean) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(
      () => {
        setHovered(open)
        // Al salir manda el mouse: el foco que haya quedado dentro no la deja abierta.
        if (!open) setFocused(false)
      },
      open ? OPEN_DELAY_MS : CLOSE_DELAY_MS,
    )
  }

  // El menú de la cuenta vive en un portal, pero React propaga sus eventos hasta aquí: se ignoran.
  const handleMouseEnter = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target instanceof Node && event.currentTarget.contains(event.target)) scheduleHover(true)
  }

  // Solo foco de teclado: un clic también enfoca, y dejaría el menú abierto al sacar el cursor.
  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.target) && event.target.matches(':focus-visible')) setFocused(true)
  }

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
  }

  const handleToggle = () => {
    window.clearTimeout(timer.current)
    setHovered(false)
    setFocused(false)
    toggleCollapsed()
  }

  return (
    // El hueco en el layout no cambia al abrirse por hover: el panel se superpone al contenido.
    <aside className={cn('sticky top-0 z-40 hidden h-dvh shrink-0 md:block', docked ? 'w-[76px]' : 'w-64')}>
      <div
        onMouseEnter={handleMouseEnter}
        onMouseLeave={() => scheduleHover(false)}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className={cn(
          'absolute inset-y-0 left-0 flex flex-col overflow-hidden border-r border-line transition-[width,box-shadow] duration-200 ease-[var(--ease-stage)] motion-reduce:transition-none',
          docked ? 'bg-surface' : 'bg-surface/60 backdrop-blur-xl',
          compact ? 'w-[76px]' : 'w-64',
          peeking && 'shadow-[24px_0_60px_-20px_#000000cc]',
        )}
      >
        <Link to="/" aria-label="Inicio" className="flex h-16 w-64 shrink-0 items-center">
          <span className="grid w-[75px] shrink-0 place-items-center">
            <Logo showWordmark={false} />
          </span>
          <span className={cn('-ml-2.5 flex flex-col gap-1 text-fg', fadeClass, compact && 'opacity-0')}>
            <FelinasWordmark className="h-[11px]" />
            <span className="text-[9px] font-semibold uppercase leading-none tracking-[0.42em] text-fg-subtle">Sistema</span>
          </span>
        </Link>

        <nav aria-label="Principal" className="hide-scrollbar flex flex-1 flex-col overflow-y-auto overflow-x-hidden px-3 pb-3">
          {groups.map((group, index) => (
            <div key={group.section} className="flex flex-col gap-0.5">
              {groups.length > 1 && (
                <div className="relative flex h-8 shrink-0 items-center">
                  {index > 0 && (
                    <span aria-hidden className={cn('absolute left-[9px] h-px w-8 bg-line', fadeClass, !compact && 'opacity-0')} />
                  )}
                  <p
                    className={cn(
                      'whitespace-nowrap px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-fg-subtle',
                      fadeClass,
                      compact && 'opacity-0',
                    )}
                  >
                    {NAV_SECTION_LABEL[group.section]}
                  </p>
                </div>
              )}
              {group.items.map((item) => (
                <NavLinkItem key={item.to} item={item} compact={compact} count={item.badge ? badges[item.badge] : 0} />
              ))}
            </div>
          ))}
        </nav>

        <div className="flex shrink-0 flex-col gap-1 border-t border-line p-3">
          {isDesktop && (
            <button
              type="button"
              onClick={handleToggle}
              aria-label={toggleLabel}
              aria-expanded={!collapsed}
              className="flex min-h-11 items-center rounded-xl text-sm text-fg-subtle transition-colors hover:bg-surface-2 hover:text-fg"
            >
              <span className="grid w-[51px] shrink-0 place-items-center">
                <ToggleIcon className="size-[18px]" aria-hidden />
              </span>
              <span className={cn('whitespace-nowrap', fadeClass, compact && 'opacity-0')}>{toggleLabel}</span>
            </button>
          )}
          <UserMenu compact={compact} onOpenChange={setMenuOpen} />
        </div>
      </div>
    </aside>
  )
}
