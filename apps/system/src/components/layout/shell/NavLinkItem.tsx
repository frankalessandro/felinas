import { Link } from '@tanstack/react-router'
import { cn } from '@/lib/cn'
import type { NavItem } from '../navigation'

interface NavLinkItemProps {
  item: NavItem
  /** Contador opcional (ej. cuentas por aprobar). */
  count?: number
  /** Solo se ve el icono; el nombre queda recortado por el ancho de la barra. */
  compact?: boolean
}

/** Ítem de navegación: el activo lleva indicador rosa, fondo tintado e icono de marca. */
export function NavLinkItem({ item, count = 0, compact = false }: NavLinkItemProps) {
  const Icon = item.icon
  const countLabel = count > 99 ? '99+' : String(count)
  return (
    <Link
      to={item.to}
      aria-label={count > 0 ? `${item.label} (${count} pendientes)` : item.label}
      activeOptions={{ exact: item.exact ?? false }}
      className={cn(
        'group relative flex h-11 shrink-0 items-center rounded-xl text-sm font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg',
        'data-[status=active]:bg-[linear-gradient(90deg,var(--color-rosa-soft),transparent)] data-[status=active]:font-semibold data-[status=active]:text-fg',
      )}
    >
      <span
        aria-hidden
        className="absolute inset-y-2.5 -left-3 w-1 rounded-r-full bg-rosa opacity-0 transition-opacity group-data-[status=active]:opacity-100"
      />
      <span className="grid w-[51px] shrink-0 place-items-center">
        <span className="relative">
          <Icon className="size-[18px] transition-colors group-data-[status=active]:text-rosa-hover" aria-hidden />
          {count > 0 && (
            <span
              className={cn(
                'absolute -right-2 -top-2 grid min-w-4 place-items-center rounded-full bg-rosa px-1 text-[10px] font-bold leading-4 text-white ring-2 ring-surface tabular-nums transition-opacity duration-150',
                !compact && 'opacity-0',
              )}
            >
              {countLabel}
            </span>
          )}
        </span>
      </span>
      <span
        className={cn(
          'flex min-w-0 flex-1 items-center whitespace-nowrap pr-3 transition-opacity duration-150 motion-reduce:transition-none',
          compact && 'opacity-0',
        )}
      >
        {item.label}
        {count > 0 && (
          <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-rosa px-1.5 text-[11px] font-bold leading-5 text-white tabular-nums">{countLabel}</span>
        )}
      </span>
    </Link>
  )
}
