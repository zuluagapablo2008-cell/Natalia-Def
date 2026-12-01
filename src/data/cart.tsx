import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { MAX_QTY, type CartItem } from '../domain/pricing.ts'

const CART_KEY = 'tienda:carrito'
const MINE_KEY = 'tienda:mis-pedidos'
const CUSTOMER_KEY = 'tienda:cliente'

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* sin almacenamiento */ }
}

interface CartApi {
  items: CartItem[]
  count: number
  add(productId: string, presentationId: string, qty?: number): void
  setQty(productId: string, presentationId: string, qty: number): void
  remove(productId: string, presentationId: string): void
  clear(): void
  open: boolean
  setOpen(v: boolean): void
}

const Ctx = createContext<CartApi | null>(null)
const same = (a: CartItem, productId: string, presentationId: string) => a.productId === productId && a.presentationId === presentationId

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => load(CART_KEY, []))
  const [open, setOpen] = useState(false)

  useEffect(() => { save(CART_KEY, items) }, [items])
  useEffect(() => {
    const on = (e: StorageEvent) => { if (e.key === CART_KEY) setItems(load(CART_KEY, [])) }
    window.addEventListener('storage', on)
    return () => window.removeEventListener('storage', on)
  }, [])

  const add = useCallback((productId: string, presentationId: string, qty = 1) => {
    setItems(list => {
      const found = list.find(x => same(x, productId, presentationId))
      if (found) return list.map(x => (x === found ? { ...x, qty: Math.min(MAX_QTY, x.qty + qty) } : x))
      return [...list, { productId, presentationId, qty: Math.min(MAX_QTY, qty) }]
    })
  }, [])

  const setQty = useCallback((productId: string, presentationId: string, qty: number) => {
    setItems(list => qty < 1
      ? list.filter(x => !same(x, productId, presentationId))
      : list.map(x => (same(x, productId, presentationId) ? { ...x, qty: Math.min(MAX_QTY, qty) } : x)))
  }, [])

  const remove = useCallback((productId: string, presentationId: string) => {
    setItems(list => list.filter(x => !same(x, productId, presentationId)))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const value = useMemo<CartApi>(() => ({
    items, count: items.reduce((s, x) => s + x.qty, 0), add, setQty, remove, clear, open, setOpen,
  }), [items, add, setQty, remove, clear, open])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useCart() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useCart fuera de CartProvider')
  return c
}

/** Códigos de los pedidos hechos desde este celular, para encontrarlos después. */
export const myOrders = () => load<string[]>(MINE_KEY, [])
export const rememberOrder = (code: string) => save(MINE_KEY, [code, ...myOrders().filter(c => c !== code)].slice(0, 20))

/** Datos del último pedido, para no volver a escribirlos. */
export interface SavedCustomer { name: string; phone: string; email: string; zoneId: string; address: string; notes: string }
export const savedCustomer = () => load<Partial<SavedCustomer>>(CUSTOMER_KEY, {})
export const rememberCustomer = (c: SavedCustomer) => save(CUSTOMER_KEY, c)
