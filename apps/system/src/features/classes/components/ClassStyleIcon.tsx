import { createElement } from 'react'
import { getClassStyleIcon } from '../styleIcon'

/** Icono SVG del estilo, en una baldosa de vidrio para acompañar el título. */
export function ClassStyleIcon({ name }: { name: string }) {
  // createElement y no <Icon />: el icono es uno de los componentes fijos de styleIcon.ts, no uno creado en cada render.
  return (
    <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-inset ring-white/25 backdrop-blur">
      {createElement(getClassStyleIcon(name), { className: 'size-5', strokeWidth: 2.25 })}
    </span>
  )
}
