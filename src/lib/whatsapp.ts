import { formatPrice } from './format'

export type OrderLine = { title: string; sku?: string | null; qty: number; price?: number | null; url?: string }

export function buildOrderMessage(opts: {
  siteName?: string
  lines: OrderLine[]
  name?: string
  phone?: string
  comment?: string
}) {
  const { siteName = 'Smart KG', lines, name, phone, comment } = opts
  const out: string[] = [`Здравствуйте! Хочу заказать на сайте ${siteName}:`, '']
  let total = 0
  lines.forEach((l, i) => {
    const sum = (l.price ?? 0) * l.qty
    total += sum
    out.push(`${i + 1}. ${l.title}`)
    const meta = [l.sku ? `артикул ${l.sku}` : null, `${l.qty} шт.`, l.price ? `${formatPrice(l.price)} за шт.` : null]
      .filter(Boolean)
      .join(', ')
    out.push(`   ${meta}`)
    if (l.url) out.push(`   ${l.url}`)
  })
  if (total > 0) out.push('', `Итого: ${formatPrice(total)}`)
  if (name) out.push(`Имя: ${name}`)
  if (phone) out.push(`Телефон: ${phone}`)
  if (comment) out.push(`Комментарий: ${comment}`)
  return { text: out.join('\n'), total }
}

export const whatsappUrl = (number: string | null | undefined, text?: string) => {
  const digits = (number ?? '').replace(/\D/g, '')
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}
