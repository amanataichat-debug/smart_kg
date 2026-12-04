'use client'
import clsx from 'clsx'
import { WhatsAppIcon } from '../icons'
import { buildOrderMessage, whatsappUrl, type OrderLine } from '@/lib/whatsapp'

export function logOrder(data: { items: { id: string | number; qty: number }[]; name?: string; phone?: string; comment?: string }) {
  try {
    fetch('/api/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, page: location.href, channel: 'whatsapp' }),
      keepalive: true,
    }).catch(() => {})
  } catch {}
}

/** Opens WhatsApp with a ready order message and saves the order in the admin. */
export function OrderButton({
  whatsapp,
  siteName,
  line,
  id,
  label = 'Заказать в WhatsApp',
  className,
}: {
  whatsapp: string
  siteName?: string
  line: OrderLine
  id: string | number
  label?: string
  className?: string
}) {
  const { text } = buildOrderMessage({ siteName, lines: [line] })
  return (
    <a
      href={whatsappUrl(whatsapp, text)}
      target="_blank"
      rel="noopener"
      onClick={() => logOrder({ items: [{ id, qty: line.qty }] })}
      className={clsx('btn btn-wa', className)}
    >
      <WhatsAppIcon /> {label}
    </a>
  )
}
