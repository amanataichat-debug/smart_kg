'use client'
import { Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { AddToCartButton } from '../cart/AddToCart'
import type { CartItem } from '../cart/CartProvider'
import { OrderButton } from '../cart/OrderButton'
import { formatPrice } from '@/lib/format'

type Props = {
  item: Omit<CartItem, 'qty'>
  url: string
  whatsapp?: string | null
  siteName?: string
}

export function QtyStepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="inline-flex h-12 items-center rounded-full bg-panel" role="group" aria-label={label}>
      <button type="button" className="grid size-12 place-items-center" onClick={() => onChange(Math.max(1, value - 1))} aria-label="Меньше">
        <Minus className="size-4" />
      </button>
      <span className="w-8 text-center font-[560] tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className="grid size-12 place-items-center" onClick={() => onChange(Math.min(99, value + 1))} aria-label="Больше">
        <Plus className="size-4" />
      </button>
    </div>
  )
}

export function BuyBox({ item, url, whatsapp, siteName }: Props) {
  const [qty, setQty] = useState(1)
  const line = { title: item.title, sku: item.sku, qty, price: item.price, url }
  return (
    <>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <QtyStepper value={qty} onChange={setQty} label="Количество" />
        {qty > 1 && <span className="price text-[15px] text-steel">Итого {formatPrice(item.price * qty)}</span>}
      </div>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row md:flex-col xl:flex-row">
        {whatsapp && <OrderButton whatsapp={whatsapp} siteName={siteName} line={line} id={item.id} className="sm:flex-1" />}
        <AddToCartButton item={item} qty={qty} className="sm:flex-1" />
      </div>

      {/* mobile sticky order bar */}
      {whatsapp && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line bg-housing/95 px-4 py-3 backdrop-blur md:hidden">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] text-steel">{item.title}</div>
            <div className="price text-[19px] font-[660]">{formatPrice(item.price * qty)}</div>
          </div>
          <OrderButton whatsapp={whatsapp} siteName={siteName} line={line} id={item.id} label="Заказать" className="btn-sm min-h-12 px-5" />
        </div>
      )}
    </>
  )
}
