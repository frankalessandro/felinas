import type { LucideIcon } from 'lucide-react'
import { Flame, Headphones, Flower2, PawPrint, RefreshCw, Star } from 'lucide-react'

/** Primer patrón que coincide gana; los estilos nuevos que creen caen en la garra de la marca. */
const ICON_BY_KEYWORD: { pattern: RegExp; icon: LucideIcon }[] = [
  { pattern: /personaliz/i, icon: Star },
  { pattern: /twerk/i, icon: Flame },
  { pattern: /hip\s?hop/i, icon: Headphones },
  { pattern: /break/i, icon: RefreshCw },
  { pattern: /flex|yoga|gimnas/i, icon: Flower2 },
]

export function getClassStyleIcon(name: string): LucideIcon {
  return ICON_BY_KEYWORD.find((entry) => entry.pattern.test(name))?.icon ?? PawPrint
}
