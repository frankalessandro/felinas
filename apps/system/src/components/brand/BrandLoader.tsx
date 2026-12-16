import { cn } from '@/lib/cn'

const sizes = { sm: 'h-8 w-9', md: 'h-12 w-[3.25rem]', lg: 'h-16 w-[4.25rem]' } as const

interface BrandLoaderProps {
  size?: keyof typeof sizes
  label?: string
  className?: string
}

/**
 * Carga de marca: la silueta de la pantera con un brillo rosa que la recorre. Reemplaza el
 * spinner genérico donde se espera una pantalla entera o una sección grande.
 */
export function BrandLoader({ size = 'md', label = 'Cargando', className }: BrandLoaderProps) {
  return (
    <span role="status" aria-label={label} className={cn('relative inline-block', sizes[size], className)}>
      <span
        aria-hidden
        className="absolute inset-0 animate-sweep bg-[length:250%_100%] bg-[linear-gradient(100deg,var(--color-surface-3)_35%,var(--color-rosa-hover)_50%,var(--color-surface-3)_65%)] [mask:url(/logo.svg)_center/contain_no-repeat] motion-reduce:animate-none motion-reduce:bg-fg-subtle"
      />
    </span>
  )
}
