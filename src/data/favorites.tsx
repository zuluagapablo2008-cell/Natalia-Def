import { useCallback, useSyncExternalStore } from 'react'

/** Favoritos del cliente. Se guardan solo en este celular, como "Tus pedidos". */
const KEY = 'tienda:favoritos'
const listeners = new Set<() => void>()
let cache: string[] | null = null

function read(): string[] {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(KEY)
    const list: unknown = raw ? JSON.parse(raw) : []
    cache = Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : []
  } catch {
    cache = []
  }
  return cache
}

function write(list: string[]) {
  cache = list
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* sin almacenamiento */ }
  listeners.forEach(l => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; l() } }
  window.addEventListener('storage', onStorage)
  return () => { listeners.delete(l); window.removeEventListener('storage', onStorage) }
}

export function useFavorites() {
  const ids = useSyncExternalStore(subscribe, read, () => [] as string[])
  const toggle = useCallback((id: string) => {
    const list = read()
    write(list.includes(id) ? list.filter(x => x !== id) : [id, ...list])
  }, [])
  return { ids, has: (id: string) => ids.includes(id), toggle }
}
