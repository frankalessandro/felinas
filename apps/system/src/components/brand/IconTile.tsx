import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

export type Tone = 'rosa' | 'violeta' | 'ambar' | 'dorado' | 'cian' | 'ok' | 'warn' | 'danger' | 'neutral'

const toneTile: Record<Tone, string> = {
  rosa: 'bg-rosa/12 text-rosa-hover ring-rosa/10',
  violeta: 'bg-violeta/12 text-violeta ring-violeta/10',
  ambar: 'bg-ambar/12 text-ambar ring-ambar/10',
  dorado: 'bg-dorado/12 text-dorado ring-dorado/12',
  cian: 'bg-cian/12 text-cian ring-cian/10',
  ok: 'bg-ok/12 text-ok ring-ok/10',
  warn: 'bg-warn/12 text-warn ring-warn/10',
  danger: 'bg-danger/12 text-danger ring-danger/10',
  neutral: 'bg-white/[0.06] text-fg-muted ring-white/[0.04]',
}

const sizes = {
  xs: 'size-6 rounded-md [&_svg]:size-3.5',
  sm: 'size-8 rounded-lg [&_svg]:size-4',
  md: 'size-10 rounded-xl [&_svg]:size-5',
  lg: 'size-12 rounded-2xl [&_svg]:size-6',
} as const

interface IconTileProps {
  icon: LucideIcon
  tone?: Tone
  size?: keyof typeof sizes
  className?: string
}

/** Icono dentro de un contenedor tintado: la forma estándar de acompañar datos y secciones. */
export function IconTile({ icon: Icon, tone = 'rosa', size = 'md', className }: IconTileProps) {
  return (
    <span aria-hidden className={cn('grid shrink-0 place-items-center ring-1 ring-inset', toneTile[tone], sizes[size], className)}>
      <Icon />
    </span>
  )
}
