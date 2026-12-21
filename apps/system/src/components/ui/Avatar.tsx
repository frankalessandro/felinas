import { useState } from 'react'
import { cn } from '@/lib/cn'

const sizes = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-14 text-lg', xl: 'size-20 text-2xl' } as const

interface AvatarProps {
  name: string
  src?: string | null
  size?: keyof typeof sizes
  className?: string
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

/** Tonos suaves para las iniciales: cada persona conserva siempre el mismo, según su nombre. */
const INITIAL_TONES = [
  'bg-rosa/15 text-rosa-hover',
  'bg-violeta/15 text-violeta',
  'bg-cian/15 text-cian',
  'bg-ambar/15 text-ambar',
  'bg-ok/15 text-ok',
  'bg-[#ff8fb8]/15 text-[#ff8fb8]',
] as const

function getInitialTone(name: string): string {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return INITIAL_TONES[hash % INITIAL_TONES.length] ?? INITIAL_TONES[0]
}

export function Avatar({ name, src, size = 'md', className }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const showImage = Boolean(src) && failedSrc !== src

  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-display font-bold ring-1 ring-inset ring-white/[0.06]',
        !showImage && getInitialTone(name),
        sizes[size],
        className,
      )}
    >
      {showImage ? (
        // Google rechaza a ratos sus fotos de perfil si la petición lleva referrer.
        <img src={src ?? undefined} alt="" referrerPolicy="no-referrer" className="size-full object-cover" onError={() => setFailedSrc(src ?? null)} />
      ) : (
        <span aria-hidden>{getInitials(name)}</span>
      )}
    </span>
  )
}
