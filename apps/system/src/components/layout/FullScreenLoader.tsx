import { BrandLoader } from '@/components/brand/BrandLoader'

/** Pantalla de carga inicial: solo la pantera con su brillo, sobre el fondo de la app. */
export function FullScreenLoader() {
  return (
    <div className="grid min-h-dvh place-items-center bg-bg">
      <BrandLoader size="lg" label="Cargando la aplicación" />
    </div>
  )
}
