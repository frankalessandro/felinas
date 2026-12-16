import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      aria-hidden
      className={cn(
        'animate-shimmer rounded-xl bg-[linear-gradient(90deg,#ffffff08_25%,#ffffff12_50%,#ffffff08_75%)] bg-[length:200%_100%]',
        className,
      )}
      {...props}
    />
  )
}
