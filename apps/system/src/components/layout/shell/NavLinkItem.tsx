import { Link } from '@tanstack/react-router'
import { Tooltip } from '@/components/ui'
import { cn } from '@/lib/cn'
import type { NavItem } from '../navigation'

interface NavLinkItemProps {
  item: NavItem
  /** Contador opcional (ej. cuentas por aprobar). */
  count?: number
  /** Solo icono, con el nombre en tooltip. */
  compact?: boolean
  onNavigate?: () => void
}

function CountBadge({ count, compact }: { count: number; compact: boolean }) {
  if (count <= 0) return null
  const label = count > 99 ? '99+' : String(count)
  return compact ? (
    <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-rosa px-1 text-[10px] font-bold leading-4 text-white ring-2 ring-surface tabular-nums">
      {label}
    </span>
  ) : (
    <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-rosa px-1.5 text-[11px] font-bold leading-5 text-white tabular-nums">{label}</span>
  )
}

/** Ítem de navegación: el activo lleva indicador rosa, fondo tintado e icono de marca. */
export function NavLinkItem({ item, count = 0, compact = false, onNavigate }: NavLinkItemProps) {
  const Icon = item.icon
  const accessibleName = count > 0 ? `${item.label} (${count} pendientes)` : item.label
  const link = (
    <Link
      to={item.to}
      onClick={onNavigate}
      aria-label={compact ? accessibleName : undefined}
      activeOptions={{ exact: item.exact ?? false }}
      className={cn(
        'group relative flex min-h-11 items-center rounded-xl text-sm font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg',
        'data-[status=active]:bg-[linear-gradient(90deg,var(--color-rosa-soft),transparent)] data-[status=active]:font-semibold data-[status=active]:text-fg',
        compact ? 'mx-auto size-11 justify-center' : 'gap-3 px-3',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute inset-y-2.5 w-1 rounded-r-full bg-rosa opacity-0 transition-opacity group-data-[status=active]:opacity-100',
          compact ? '-left-[14px]' : '-left-3',
        )}
      />
      <span className="relative">
        <Icon className="size-[18px] shrink-0 transition-colors group-data-[status=active]:text-rosa-hover" aria-hidden />
        {compact && <CountBadge count={count} compact />}
      </span>
      {!compact && (
        <>
          <span className="truncate">{item.label}</span>
          <CountBadge count={count} compact={false} />
          {count > 0 && <span className="sr-only">, {count} pendientes</span>}
        </>
      )}
    </Link>
  )

  return compact ? (
    <Tooltip content={accessibleName} side="right">
      {link}
    </Tooltip>
  ) : (
    link
  )
}
