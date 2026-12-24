import { useCallback, useEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import { Icon } from './Icon.tsx'

type Tag = 'div' | 'nav'

/**
 * Fila que se desliza de lado, con flechas para avanzar y retroceder.
 * Las flechas solo aparecen cuando hay más contenido hacia ese lado, el borde se desvanece
 * para que se note que sigue, y la opción elegida se centra sola.
 */
export function HScroll({ as = 'div', className = '', wrapClass = '', scrollRef, active, children, ...rest }: {
  as?: Tag
  className?: string
  wrapClass?: string
  scrollRef?: Ref<HTMLElement>
  /** Cuando cambia, se centra la opción elegida. */
  active?: unknown
  children: ReactNode
  role?: string
  'aria-label'?: string
}) {
  const el = useRef<HTMLElement | null>(null)
  const [edge, setEdge] = useState({ l: false, r: false })

  const setRef = useCallback((node: HTMLElement | null) => {
    el.current = node
    if (typeof scrollRef === 'function') scrollRef(node)
    else if (scrollRef) (scrollRef as { current: HTMLElement | null }).current = node
  }, [scrollRef])

  useEffect(() => {
    const node = el.current
    if (!node) return
    const update = () => {
      const max = node.scrollWidth - node.clientWidth
      const l = node.scrollLeft > 4
      const r = node.scrollLeft < max - 4
      setEdge(e => (e.l === l && e.r === r ? e : { l, r }))
    }
    update()
    node.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(node)
    for (const c of Array.from(node.children)) ro.observe(c)
    void document.fonts?.ready.then(update)
    return () => { node.removeEventListener('scroll', update); ro.disconnect() }
  }, [children])

  useEffect(() => {
    const node = el.current
    const on = node?.querySelector<HTMLElement>(':scope > .active, :scope > .on, :scope > [aria-selected="true"]')
    if (!node || !on) return
    const box = node.getBoundingClientRect(), item = on.getBoundingClientRect()
    if (item.left >= box.left + 24 && item.right <= box.right - 24) return
    node.scrollBy({ left: item.left - box.left - box.width / 2 + item.width / 2, behavior: 'smooth' })
  }, [active])

  const go = (dir: -1 | 1) => {
    const node = el.current
    if (node) node.scrollBy({ left: dir * Math.max(140, node.clientWidth * 0.7), behavior: 'smooth' })
  }

  const T = as
  return (
    <div className={`hs ${edge.l ? 'hs-l' : ''} ${edge.r ? 'hs-r' : ''} ${wrapClass}`}>
      <button type="button" className="hs-arrow hs-prev" onClick={() => go(-1)} aria-label="Ver anteriores" tabIndex={edge.l ? 0 : -1} aria-hidden={!edge.l}>
        <Icon name="left" size={18} />
      </button>
      <T ref={setRef} className={`hs-track ${className}`} {...rest}>{children}</T>
      <button type="button" className="hs-arrow hs-next" onClick={() => go(1)} aria-label="Ver más" tabIndex={edge.r ? 0 : -1} aria-hidden={!edge.r}>
        <Icon name="right" size={18} />
      </button>
    </div>
  )
}
