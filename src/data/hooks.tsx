import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import { LocalStore } from './localStore.ts'
import type { ShopStore } from './store.ts'

let singleton: ShopStore | null = null
/** Hoy siempre LocalStore. Cuando se configure Supabase, aquí se elige SupabaseStore. */
export function getStore(): ShopStore {
  singleton ??= new LocalStore()
  return singleton
}

const Ctx = createContext<ShopStore | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const store = useMemo(getStore, [])
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore fuera de StoreProvider')
  return s
}

export function useSnapshot() {
  const s = useStore()
  const sub = useCallback((l: () => void) => s.subscribe(l), [s])
  return useSyncExternalStore(sub, () => s.getSnapshot())
}

export const useCatalog = () => useSnapshot().catalog
