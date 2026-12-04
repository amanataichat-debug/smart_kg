'use client'
import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from 'react'

export type CartItem = {
  id: string | number
  slug: string
  title: string
  sku?: string | null
  price: number
  image?: string | null
  qty: number
}

type CartCtx = {
  items: CartItem[]
  count: number
  total: number
  ready: boolean
  add: (item: Omit<CartItem, 'qty'>, qty?: number) => void
  setQty: (id: CartItem['id'], qty: number) => void
  remove: (id: CartItem['id']) => void
  clear: () => void
  lastAdded: { title: string; at: number } | null
}

const Ctx = createContext<CartCtx | null>(null)
const KEY = 'smartkg-cart-v1'

// --- localStorage-backed store, shared between tabs ---
const EMPTY: CartItem[] = []
const listeners = new Set<() => void>()
let cache: CartItem[] | null = null

function readCart(): CartItem[] {
  if (cache) return cache
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '[]')
    cache = Array.isArray(parsed) ? parsed : []
  } catch {
    cache = []
  }
  return cache
}

function writeCart(next: CartItem[]) {
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {}
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return
    cache = null
    cb()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', onStorage)
  }
}

const update = (fn: (prev: CartItem[]) => CartItem[]) => writeCart(fn(readCart()))

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribe, readCart, () => EMPTY)
  // false during server render and hydration, true once the saved cart is readable
  const ready = useSyncExternalStore(subscribe, () => true, () => false)
  const [lastAdded, setLastAdded] = useState<CartCtx['lastAdded']>(null)

  const add = useCallback<CartCtx['add']>((item, qty = 1) => {
    update((prev) => {
      const found = prev.find((i) => i.id === item.id)
      if (found) return prev.map((i) => (i.id === item.id ? { ...i, ...item, qty: Math.min(99, i.qty + qty) } : i))
      return [...prev, { ...item, qty }]
    })
    setLastAdded({ title: item.title, at: Date.now() })
  }, [])

  const setQty = useCallback<CartCtx['setQty']>((id, qty) => {
    update((prev) =>
      qty <= 0 ? prev.filter((i) => i.id !== id) : prev.map((i) => (i.id === id ? { ...i, qty: Math.min(99, qty) } : i)),
    )
  }, [])

  const remove = useCallback((id: CartItem['id']) => update((prev) => prev.filter((i) => i.id !== id)), [])
  const clear = useCallback(() => writeCart([]), [])

  const value = useMemo(
    () => ({
      items,
      ready,
      count: items.reduce((s, i) => s + i.qty, 0),
      total: items.reduce((s, i) => s + i.qty * i.price, 0),
      add,
      setQty,
      remove,
      clear,
      lastAdded,
    }),
    [items, ready, add, setQty, remove, clear, lastAdded],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useCart() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useCart outside CartProvider')
  return ctx
}
