import { useMediaQuery } from '@/hooks/useMediaQuery'
import type { CalendarViewMode } from '@/lib/dates'

export const TABLET_QUERY = '(min-width: 768px)'

/**
 * Periodo que de verdad se ve: en móvil siempre una semana (la tira de días), aunque la URL diga
 * "mes". Las pantallas lo usan para pedir los datos del rango correcto.
 */
export function useEffectiveCalendarView(view: CalendarViewMode): CalendarViewMode {
  return useMediaQuery(TABLET_QUERY) ? view : 'week'
}
