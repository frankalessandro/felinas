import { FelinasMark, FelinasWordmark } from '@/components/brand/FelinasLogo'
import { cn } from '@/lib/cn'

interface LogoProps {
  className?: string
  showWordmark?: boolean
}

/** Marca de la app: la pantera en blanco y, al lado, FELINAS con la etiqueta del sistema. */
export function Logo({ className, showWordmark = true }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 text-fg', className)}>
      <FelinasMark className="h-8" />
      {showWordmark && (
        <span className="flex flex-col gap-1">
          <FelinasWordmark className="h-[11px]" />
          <span className="text-[9px] font-semibold uppercase leading-none tracking-[0.42em] text-fg-subtle">Sistema</span>
        </span>
      )}
    </span>
  )
}
