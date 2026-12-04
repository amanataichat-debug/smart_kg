'use client'
import { Trash2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { useCart } from './CartProvider'
import { QtyStepper } from '../catalog/BuyBox'
import { WhatsAppIcon } from '../icons'
import { logOrder } from './OrderButton'
import { cameraWord, formatPrice } from '@/lib/format'
import { buildOrderMessage, whatsappUrl } from '@/lib/whatsapp'

export function CartView({ whatsapp, siteName, baseUrl }: { whatsapp?: string | null; siteName?: string; baseUrl: string }) {
  const { items, total, count, setQty, remove, clear, ready } = useCart()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [comment, setComment] = useState('')
  const [sent, setSent] = useState<string | null>(null)

  if (!ready) return <div className="mt-10 h-40 animate-pulse rounded-[var(--radius-photo)] bg-panel" />

  if (sent) {
    return (
      <div className="mt-10 max-w-xl rounded-[var(--radius-photo)] bg-panel p-8">
        <h2 className="display text-[28px] font-[640]">Заказ открыт в WhatsApp</h2>
        <p className="mt-3 text-steel">Отправьте сообщение в чате — мы ответим, подтвердим наличие и время доставки.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={sent} target="_blank" rel="noopener" className="btn btn-wa">
            <WhatsAppIcon /> Открыть WhatsApp ещё раз
          </a>
          <Link href="/catalog" className="btn btn-ghost">Вернуться в каталог</Link>
        </div>
      </div>
    )
  }

  if (!items.length) {
    return (
      <div className="mt-10 rounded-[var(--radius-photo)] bg-panel px-6 py-16 text-center">
        <h2 className="display text-[28px] font-[640]">В корзине пока пусто</h2>
        <p className="mx-auto mt-3 max-w-[40ch] text-steel">Добавьте камеры из каталога — отправим весь заказ одним сообщением в WhatsApp.</p>
        <Link href="/catalog" className="btn btn-primary mt-6">Открыть каталог</Link>
      </div>
    )
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!whatsapp) return
    const { text } = buildOrderMessage({
      siteName,
      lines: items.map((i) => ({ title: i.title, sku: i.sku, qty: i.qty, price: i.price, url: `${baseUrl}/catalog/${i.slug}` })),
      name: name.trim(),
      phone: phone.trim(),
      comment: comment.trim(),
    })
    const url = whatsappUrl(whatsapp, text)
    logOrder({ items: items.map((i) => ({ id: i.id, qty: i.qty })), name, phone, comment })
    window.open(url, '_blank', 'noopener')
    setSent(url)
    clear()
  }

  return (
    <div className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
      <ul className="divide-y divide-line border-y border-line">
        {items.map((i) => (
          <li key={i.id} className="grid grid-cols-[88px_minmax(0,1fr)] gap-4 py-5 sm:grid-cols-[112px_minmax(0,1fr)_auto] sm:items-center">
            <div className="relative aspect-square overflow-hidden rounded-[16px] bg-panel">
              {i.image && <Image src={i.image} alt="" fill sizes="112px" className="object-contain p-2" />}
            </div>
            <div className="min-w-0">
              <Link href={`/catalog/${i.slug}`} className="line-clamp-2 text-[15px] font-[520] hover:underline">{i.title}</Link>
              {i.sku && <div className="mt-1 text-[13px] text-steel">Артикул {i.sku}</div>}
              <div className="price mt-1 text-[15px] text-steel">{formatPrice(i.price)} за шт.</div>
            </div>
            <div className="col-start-2 flex items-center justify-between gap-4 sm:col-start-3 sm:flex-col sm:items-end">
              <div className="price text-[18px] font-[640]">{formatPrice(i.price * i.qty)}</div>
              <div className="flex items-center gap-2">
                <QtyStepper value={i.qty} onChange={(n) => setQty(i.id, n)} label={`Количество: ${i.title}`} />
                <button type="button" onClick={() => remove(i.id)} className="grid size-12 place-items-center rounded-full text-steel hover:bg-panel hover:text-rec" aria-label={`Удалить ${i.title}`}>
                  <Trash2 className="size-5" />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <form onSubmit={submit} className="h-fit rounded-[var(--radius-photo)] bg-panel p-6 md:p-8 lg:sticky lg:top-24">
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-steel">{cameraWord(count)}</span>
          <span className="price text-[32px] font-[680]">{formatPrice(total)}</span>
        </div>
        <div className="mt-6 space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-[14px] font-[560]">Имя</span>
            <input className="field bg-housing" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[14px] font-[560]">Телефон</span>
            <input className="field bg-housing" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="+996" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[14px] font-[560]">Комментарий</span>
            <textarea className="field min-h-24 bg-housing" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Нужен монтаж, адрес, удобное время" />
          </label>
        </div>
        <button type="submit" className="btn btn-wa mt-6 w-full" disabled={!whatsapp}>
          <WhatsAppIcon /> Отправить заказ в WhatsApp
        </button>
        <p className="mt-3 text-[13px] text-steel">
          Откроется WhatsApp с готовым сообщением: список камер, количество и сумма. Останется нажать «Отправить».
        </p>
      </form>
    </div>
  )
}
