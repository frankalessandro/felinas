import { cn } from '@/lib/cn'
import { MARK_PATH, MARK_VIEWBOX, WORDMARK_PATH, WORDMARK_VIEWBOX } from './logoPaths'

interface LogoPartProps {
  className?: string
  /** Nombre accesible; sin él la pieza es decorativa. */
  title?: string
}

/** La pantera con el perfil de mujer. Toma el color del texto (`currentColor`). */
export function FelinasMark({ className, title }: LogoPartProps) {
  return (
    <svg viewBox={MARK_VIEWBOX} className={cn('h-8 w-auto shrink-0', className)} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <path fill="currentColor" fillRule="evenodd" d={MARK_PATH} />
    </svg>
  )
}

/** La palabra FELINAS con su tipografía original. */
export function FelinasWordmark({ className, title }: LogoPartProps) {
  return (
    <svg viewBox={WORDMARK_VIEWBOX} className={cn('h-3 w-auto shrink-0', className)} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <path fill="currentColor" fillRule="evenodd" d={WORDMARK_PATH} />
    </svg>
  )
}
