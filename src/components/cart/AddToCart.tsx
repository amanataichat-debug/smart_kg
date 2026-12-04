'use client'
import clsx from 'clsx'
import { Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { useCart, type CartItem } from './CartProvider'

type Item = Omit<CartItem, 'qty'>

export function AddToCartIcon({ item, className }: { item: Item; className?: string }) {
  const { add } = useCart()
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault()
        add(item)
        setDone(true)
        setTimeout(() => setDone(false), 1400)
      }}
      className={clsx(
        'relative z-10 grid shrink-0 place-items-center rounded-full transition-[background-color,transform] duration-150 active:scale-90',
        done ? 'bg-wa text-white' : 'bg-lens text-housing hover:bg-[#1b2f45]',
        className ?? 'size-11',
      )}
      aria-label={done ? `${item.title} в корзине` : `Добавить в корзину: ${item.title}`}
    >
      {done ? <Check className="size-5" /> : <Plus className="size-5" />}
    </button>
  )
}

export function AddToCartButton({ item, qty = 1, className }: { item: Item; qty?: number; className?: string }) {
  const { add } = useCart()
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        add(item, qty)
        setDone(true)
        setTimeout(() => setDone(false), 1600)
      }}
      className={clsx('btn btn-ghost', className)}
    >
      {done ? <Check className="size-5" /> : <Plus className="size-5" />}
      {done ? 'В корзине' : 'Добавить в корзину'}
    </button>
  )
}
