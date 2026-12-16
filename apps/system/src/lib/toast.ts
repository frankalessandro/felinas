import type { SileoOptions } from 'sileo'

// sileo arrastra `motion` (~100 KB gzip) y no hace falta para pintar la primera pantalla: se carga
// aparte, en cuanto el <Toaster> diferido del layout raíz lo pide o cuando sale el primer aviso.
const loadSileo = () => import('sileo').then((module) => module.sileo)

type ToastOptions = Pick<SileoOptions, 'title' | 'description' | 'duration' | 'button'>

function show(kind: 'success' | 'error' | 'info', options: ToastOptions): void {
  void loadSileo().then((sileo) => sileo[kind](options))
}

/** Único punto de entrada a los avisos emergentes de la app. */
export const toast = {
  success: (options: ToastOptions) => show('success', options),
  error: (options: ToastOptions) => show('error', options),
  info: (options: ToastOptions) => show('info', options),
}
