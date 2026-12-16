import { cn } from '@/lib/cn'

const sizes = { sm: 'size-4', md: 'size-6', lg: 'size-10' } as const

interface SpinnerProps {
  size?: keyof typeof sizes
  label?: string
  className?: string
}

/** Arco fino que gira sobre un aro tenue. Para botones y cargas pequeñas. */
export function Spinner({ size = 'md', label = 'Cargando', className }: SpinnerProps) {
  return (
    <svg role="status" aria-label={label} viewBox="0 0 24 24" fill="none" className={cn('animate-spin', sizes[size], className)}>
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
      <path d="M21.5 12a9.5 9.5 0 0 0-9.5-9.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}
