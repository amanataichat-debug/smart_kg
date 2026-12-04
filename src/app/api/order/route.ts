import config from '@payload-config'
import { getPayload } from 'payload'
import { plural } from '@/lib/format'

export const dynamic = 'force-dynamic'

const hits = new Map<string, number[]>()
const limited = (ip: string) => {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000)
  recent.push(now)
  hits.set(ip, recent)
  return recent.length > 12
}

type Body = {
  items?: { id: number | string; qty: number }[]
  name?: string
  phone?: string
  comment?: string
  page?: string
  channel?: 'whatsapp' | 'callback'
  website?: string // honeypot
}

/** Saves an order from the site as a lead in the admin. The customer is sent to WhatsApp by the browser. */
export async function POST(request: Request) {
  let body: Body
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Неверный формат заявки' }, { status: 400 })
  }
  if (body.website) return Response.json({ ok: true }) // bot
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  if (limited(ip)) return Response.json({ error: 'Слишком много заявок, попробуйте позже' }, { status: 429 })

  const payload = await getPayload({ config })
  const wanted = (Array.isArray(body.items) ? body.items : [])
    .slice(0, 50)
    .filter((i) => i && Number.isInteger(Number(i.id)) && Number(i.id) > 0 && Number(i.qty) > 0)
  const { docs } = wanted.length
    ? await payload.find({
        collection: 'products',
        where: { id: { in: wanted.map((i) => Number(i.id)) } },
        depth: 0,
        limit: 50,
        select: { title: true, sku: true, price: true },
      })
    : { docs: [] }

  const items = docs.map((p) => {
    const qty = Math.min(99, Math.max(1, Number(wanted.find((w) => String(w.id) === String(p.id))?.qty ?? 1)))
    return { product: p.id, title: p.title, sku: p.sku ?? undefined, qty, price: p.price ?? 0 }
  })
  const total = items.reduce((s, i) => s + i.qty * (i.price ?? 0), 0)
  const clip = (s?: string, n = 200) => (s ?? '').toString().slice(0, n).trim() || undefined
  // nothing to act on: no known product and no way to call back
  if (items.length === 0 && !clip(body.phone, 40)) {
    return Response.json({ error: 'Добавьте товар или укажите телефон' }, { status: 400 })
  }
  const summary =
    items.length === 0
      ? 'Заявка на консультацию'
      : items.length === 1
        ? `${items[0].title}${items[0].qty > 1 ? ` × ${items[0].qty}` : ''}`
        : `${items.length} ${plural(items.length, ['товар', 'товара', 'товаров'])}: ${items[0].title}…`

  await payload.create({
    collection: 'leads',
    overrideAccess: true,
    data: {
      summary: summary.slice(0, 180),
      status: 'new',
      channel: body.channel === 'callback' ? 'callback' : 'whatsapp',
      name: clip(body.name, 80),
      phone: clip(body.phone, 40),
      comment: clip(body.comment, 1000),
      items,
      total,
      page: clip(body.page, 300),
    },
  })
  return Response.json({ ok: true })
}
