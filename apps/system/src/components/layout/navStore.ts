import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface NavState {
  /** Preferencia de escritorio: barra lateral solo con iconos. En tablet siempre va compacta. */
  collapsed: boolean
  toggleCollapsed: () => void
}

export const useNavStore = create<NavState>()(
  persist(
    (set) => ({
      collapsed: false,
      toggleCollapsed: () => set((state) => ({ collapsed: !state.collapsed })),
    }),
    { name: 'felinas-nav' },
  ),
)
