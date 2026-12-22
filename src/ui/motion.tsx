import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon.tsx'

/**
 * Detalles de movimiento de la tienda: aparición al hacer scroll, números que cuentan,
 * vuelo al carrito, resaltado que se desliza entre pestañas y botón de enviar con progreso.
 * Todo respeta la opción del sistema de reducir el movimiento.
 */

export const reducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms))

/**
 * Hace subir suavemente todo lo que tenga data-reveal cuando entra en pantalla.
 * Dentro de un contenedor con data-stagger, cada hijo entra un poco después del anterior.
 * Se monta una vez y vigila también lo que aparezca después, al cambiar de página.
 */
export function useScrollReveal() {
  useEffect(() => {
    const root = document.documentElement
    if (reducedMotion() || !('IntersectionObserver' in window)) return
    root.classList.add('motion')
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        e.target.classList.add('is-in')
        io.unobserve(e.target)
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })
    const seen = new WeakSet<Element>()
    const scan = () => {
      document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-in), [data-stagger] > *:not(.is-in)').forEach(el => {
        if (seen.has(el)) return
        seen.add(el)
        const parent = el.parentElement
        if (parent?.hasAttribute('data-stagger')) {
          const i = Array.prototype.indexOf.call(parent.children, el)
          el.style.setProperty('--rv-delay', `${Math.min(i, 8) * 70}ms`)
        }
        io.observe(el)
      })
    }
    scan()
    const mo = new MutationObserver(scan)
    mo.observe(document.body, { childList: true, subtree: true })
    return () => { mo.disconnect(); io.disconnect(); root.classList.remove('motion') }
  }, [])
}

/** Un número que cuenta desde cero hasta su valor cuando aparece en pantalla. */
export function CountUp({ to, duration = 1400, suffix = '' }: { to: number; duration?: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [value, setValue] = useState(() => (reducedMotion() ? to : 0))
  useEffect(() => {
    const el = ref.current
    if (!el || reducedMotion() || !('IntersectionObserver' in window)) { setValue(to); return }
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const start = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration)
        setValue(Math.round(to * (1 - Math.pow(1 - t, 3))))
        if (t < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, { threshold: 0.4 })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [to, duration])
  return <span ref={ref} className="num">{value.toLocaleString('es-CO')}{suffix}</span>
}

/** Un valor que se desliza de un número al otro cuando cambia, como el total al elegir la zona. */
export function useTween(target: number, duration = 450) {
  const [value, setValue] = useState(target)
  const from = useRef(target)
  useEffect(() => {
    if (reducedMotion() || from.current === target) { from.current = target; setValue(target); return }
    const a = from.current
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const v = Math.round(a + (target - a) * (1 - Math.pow(1 - t, 3)))
      from.current = v
      setValue(v)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])
  return value
}

/**
 * Hace volar una copia de la foto del producto hasta el carrito del encabezado.
 * Devuelve cuándo terminó, por si después hay que abrir el carrito.
 */
export function flyToCart(from: Element | null | undefined): Promise<void> {
  const target = document.querySelector('.cart-btn')
  if (!from || !target || reducedMotion() || !('animate' in Element.prototype)) return Promise.resolve()
  const a = from.getBoundingClientRect()
  const b = target.getBoundingClientRect()
  if (!a.width || !a.height) return Promise.resolve()
  const ghost = from.cloneNode(true) as HTMLElement
  ghost.classList.add('fly-ghost')
  Object.assign(ghost.style, {
    position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`,
    margin: '0', zIndex: '1000', pointerEvents: 'none',
  })
  document.body.appendChild(ghost)
  const dx = b.left + b.width / 2 - (a.left + a.width / 2)
  const dy = b.top + b.height / 2 - (a.top + a.height / 2)
  const end = Math.max(0.06, 36 / Math.max(a.width, a.height))
  const anim = ghost.animate([
    { transform: 'translate(0, 0) scale(1)', opacity: 1, borderRadius: '20px' },
    { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 90}px) scale(${(1 + end) / 2.2})`, opacity: 0.95, borderRadius: '40%', offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px) scale(${end})`, opacity: 0.3, borderRadius: '50%' },
  ], { duration: 720, easing: 'cubic-bezier(.55, 0, .25, 1)' })
  return new Promise(resolve => {
    const done = () => { ghost.remove(); target.classList.remove('caught'); void (target as HTMLElement).offsetWidth; target.classList.add('caught'); resolve() }
    anim.onfinish = done
    anim.oncancel = done
  })
}

/**
 * Resaltado que se desliza hasta la pestaña activa en vez de saltar.
 * El contenedor recibe la clase glider y el resaltado se dibuja con su ::before.
 */
export function useGlider<T extends HTMLElement>(dep: unknown) {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const on = el.querySelector<HTMLElement>(':scope > .active, :scope > .on, :scope > [aria-selected="true"]')
      if (!on) { el.style.setProperty('--g-o', '0'); return }
      el.style.setProperty('--g-x', `${on.offsetLeft}px`)
      el.style.setProperty('--g-y', `${on.offsetTop}px`)
      el.style.setProperty('--g-w', `${on.offsetWidth}px`)
      el.style.setProperty('--g-h', `${on.offsetHeight}px`)
      el.style.setProperty('--g-o', '1')
      el.toggleAttribute('data-g-accent', on.classList.contains('nav-recipes'))
    }
    update()
    // La primera vez aparece en su sitio, sin deslizarse desde la izquierda.
    requestAnimationFrame(() => el.classList.add('glider-ready'))
    const ro = new ResizeObserver(update)
    ro.observe(el)
    void document.fonts?.ready.then(update)
    return () => ro.disconnect()
  }, [dep])
  return ref
}

/**
 * Muestra una barra cuando el elemento observado ya salió de la pantalla por arriba,
 * como el botón de agregar al bajar en la página del producto.
 */
export function usePassed<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [passed, setPassed] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => setPassed(!e.isIntersecting && e.boundingClientRect.top < 0))
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return [ref, passed] as const
}

export type SendPhase = 'idle' | 'sending' | 'done'

/** Marca el envío como listo un momento antes de seguir, para que se vea el chulo. */
export async function finishSend(setPhase: (p: SendPhase) => void, startedAt = 0) {
  if (!reducedMotion()) await sleep(Math.max(0, 900 - (Date.now() - startedAt)))
  setPhase('done')
  if (!reducedMotion()) await sleep(700)
}

/** Botón de enviar que se vuelve una barra de progreso y termina con un chulo. */
export function SendButton({ phase, children, className = '', disabled, doneLabel = 'Listo', type = 'submit', onClick }: {
  phase: SendPhase; children: ReactNode; className?: string; disabled?: boolean; doneLabel?: string
  type?: 'submit' | 'button'; onClick?: () => void
}) {
  return (
    <button type={type} onClick={onClick} className={`btn send-btn is-${phase} ${className}`} disabled={disabled || phase !== 'idle'} aria-live="polite">
      <span className="send-label">{children}</span>
      <span className="send-track" aria-hidden="true"><span className="send-bar" /></span>
      <span className="send-done"><span className="send-tick"><Icon name="check" size={18} /></span>{doneLabel}</span>
      {phase === 'sending' && <span className="sr-only">Enviando</span>}
    </button>
  )
}
