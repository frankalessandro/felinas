import type { LucideIcon } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { IconTile, type Tone } from '@/components/brand/IconTile'
import { cn } from '@/lib/cn'

/**
 * Tres niveles de jerarquía, uno por intención:
 * - `hero`: la pieza que dice qué hacer ahora. Máximo una por pantalla.
 * - `default`: contenido principal.
 * - `muted`: apoyo (reglas, ayudas, listas secundarias): sin sombra, se retira visualmente.
 */
export type CardVariant = 'hero' | 'default' | 'muted'

const variants: Record<CardVariant, string> = {
  hero: 'relative overflow-hidden rounded-3xl border border-transparent bg-hero shadow-hero',
  default: 'rounded-2xl border border-line bg-surface shadow-card',
  muted: 'rounded-2xl border border-line bg-white/[0.015]',
}

interface CardProps extends ComponentProps<'div'> {
  variant?: CardVariant
}

export function Card({ className, variant = 'default', ...props }: CardProps) {
  return <div className={cn(variants[variant], className)} {...props} />
}

export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-1 p-5 pb-3', className)} {...props} />
}

export function CardTitle({ className, ...props }: ComponentProps<'h3'>) {
  return <h3 className={cn('font-display text-lg font-extrabold leading-tight', className)} {...props} />
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('text-sm text-fg-muted', className)} {...props} />
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('p-5 pt-2', className)} {...props} />
}

export function CardFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex items-center gap-3 border-t border-line p-5 pt-4', className)} {...props} />
}

interface SectionTitleProps {
  title: string
  description?: string
  icon?: LucideIcon
  tone?: Tone
  /** Contador o acción a la derecha (Badge, enlace "Ver todo"…). */
  aside?: ReactNode
  as?: 'h2' | 'h3'
  /** Para `aria-labelledby` de la sección que encabeza. */
  id?: string
  className?: string
}

/** Encabezado estándar de una tarjeta o sección: icono, título, descripción breve y acción. */
export function SectionTitle({ title, description, icon, tone = 'neutral', aside, as: Heading = 'h2', id, className }: SectionTitleProps) {
  return (
    <div className={cn('flex items-start justify-between gap-3', className)}>
      <div className="flex min-w-0 items-center gap-3">
        {icon && <IconTile icon={icon} tone={tone} size="sm" />}
        <div className="min-w-0">
          <Heading id={id} className="text-balance font-display text-base font-bold leading-tight">{title}</Heading>
          {description && <p className="mt-0.5 text-xs text-fg-subtle">{description}</p>}
        </div>
      </div>
      {aside && <div className="flex shrink-0 items-center gap-2">{aside}</div>}
    </div>
  )
}
