import { BrandLoader } from '@/components/brand/BrandLoader'

/** Mientras carga una pantalla dentro de la app: discreto, sin tapar el menú. */
export function PagePending() {
  return (
    <div className="grid min-h-[50dvh] place-items-center">
      <BrandLoader label="Cargando la pantalla" />
    </div>
  )
}
