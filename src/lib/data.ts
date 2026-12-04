import 'server-only'
import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import { cache } from 'react'
import type { Category, Product, SiteSetting } from '@/payload-types'
import { matches, toCatalogItem, type CatalogItem, type CatalogQuery } from './catalog'
import type { CameraType, Feature, FormFactor } from './delta/classify'
import { SITE_TAG } from './revalidate'

export const getClient = cache(() => getPayload({ config }))

export const getSettings = cache(async (): Promise<SiteSetting> => {
  const payload = await getClient()
  return payload.findGlobal({ slug: 'site-settings', depth: 1 })
})

export const getCategories = cache(async (): Promise<Category[]> => {
  const payload = await getClient()
  const { docs } = await payload.find({ collection: 'categories', sort: 'order', limit: 50, depth: 1 })
  return docs
})

/** All products visible on the site, slimmed down for cards and the catalog. Shared across requests and builds. */
const loadCatalogItems = unstable_cache(
  async (): Promise<CatalogItem[]> => {
    const payload = await getPayload({ config })
    const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
    const { docs } = await payload.find({
      collection: 'products',
      where: {
        and: [
          { hidden: { not_equals: true } },
          { price: { greater_than: 0 } },
          ...(settings.hideOutOfStock ? [{ inStock: { equals: true } }] : []),
        ],
      },
      limit: 2000,
      depth: 1,
      sort: 'price',
      pagination: false,
      select: {
        title: true,
        slug: true,
        price: true,
        oldPrice: true,
        inStock: true,
        images: true,
        brand: true,
        category: true,
        cameraType: true,
        formFactor: true,
        megapixels: true,
        lens: true,
        features: true,
        featured: true,
        sku: true,
        createdAt: true,
      },
    })
    return (docs as Product[]).map(toCatalogItem)
  },
  ['catalog-items-v1'],
  { tags: [SITE_TAG], revalidate: 300 },
)

export const getCatalogItems = cache(() => loadCatalogItems())

export const getProduct = cache(async (slug: string): Promise<Product | null> => {
  const payload = await getClient()
  const { docs } = await payload.find({
    collection: 'products',
    where: { and: [{ slug: { equals: slug } }, { hidden: { not_equals: true } }] },
    limit: 1,
    depth: 1,
  })
  return docs[0] ?? null
})

export async function getFeatured(limit = 8) {
  const all = await getCatalogItems()
  const featured = all.filter((p) => p.featured && p.inStock)
  if (featured.length >= limit) return featured.slice(0, limit)
  // fall back: one popular mid-price model per brand, in stock, with photo
  const picked: CatalogItem[] = [...featured]
  const byBrand = new Map<string, CatalogItem[]>()
  for (const p of all) {
    if (!p.inStock || !p.img || p.kind || picked.includes(p)) continue
    const b = p.brand ?? 'other'
    byBrand.set(b, [...(byBrand.get(b) ?? []), p])
  }
  const pools = [...byBrand.values()].map((ps) => ps.filter((p) => (p.mp ?? 0) >= 2))
  while (picked.length < limit && pools.some((p) => p.length)) {
    for (const pool of pools) {
      if (picked.length >= limit) break
      const p = pool.splice(Math.floor(pool.length / 3), 1)[0]
      if (p) picked.push(p)
    }
  }
  return picked
}

const coverOf = (items: CatalogItem[]) =>
  items.find((p) => p.img && p.inStock && !p.kind && (p.mp ?? 0) >= 4) ?? items.find((p) => p.img && !p.kind) ?? null

export async function getCategoryStats() {
  const [all, categories] = await Promise.all([getCatalogItems(), getCategories()])
  return categories.map((c) => {
    const items = all.filter((p) => p.category === c.slug)
    return {
      category: c,
      count: items.length,
      minPrice: items.length ? Math.min(...items.map((p) => p.price)) : null,
      cover: coverOf(items),
    }
  })
}

export async function getPtzStats() {
  const all = await getCatalogItems()
  const items = all.filter((p) => p.form === 'ptz')
  return {
    count: items.length,
    minPrice: items.length ? Math.min(...items.map((p) => p.price)) : null,
    cover: coverOf(items),
  }
}

export async function getSimilar(product: Product, limit = 4) {
  const all = await getCatalogItems()
  const price = product.price ?? 0
  return all
    .filter((p) => p.id !== product.id && p.type === product.cameraType && p.inStock && !p.kind)
    .sort(
      (a, b) =>
        Number(b.form === product.formFactor) - Number(a.form === product.formFactor) ||
        Math.abs(a.price - price) - Math.abs(b.price - price),
    )
    .slice(0, limit)
}

export const SCENARIOS = [
  {
    key: 'flat',
    title: 'Квартира',
    text: 'Wi-Fi камера на полку или стену. Смотрите за домом, детьми и питомцами с телефона и говорите через динамик.',
    query: { type: ['wifi'] as CameraType[] },
    href: '/catalog?type=wifi',
    hint: 'Wi-Fi, 3–5 Мп, двусторонняя связь',
  },
  {
    key: 'house',
    title: 'Частный дом',
    text: 'Уличные IP-камеры по периметру, у ворот и над входом. Цветная картинка ночью, запись на регистратор.',
    query: { type: ['ip'] as CameraType[], feat: ['outdoor', 'color-night'] as Feature[], mp: 4 },
    href: '/catalog?type=ip&feat=outdoor,color-night&mp=4',
    hint: 'IP, от 4 Мп, цветная ночью, IP67',
  },
  {
    key: 'shop',
    title: 'Магазин и офис',
    text: 'Купольные камеры под потолком над кассой, входом и складом. Микрофон и распознавание людей.',
    query: { type: ['ip'] as CameraType[], form: ['dome', 'turret'] as FormFactor[], feat: ['mic'] as Feature[] },
    href: '/catalog?type=ip&form=dome,turret&feat=mic',
    hint: 'Купольные, с микрофоном',
  },
  {
    key: 'warehouse',
    title: 'Склад и парковка',
    text: 'Камеры с дальней подсветкой и поворотные PTZ. Видят людей и машины, присылают тревогу на телефон.',
    query: { type: ['ip'] as CameraType[], feat: ['ai'] as Feature[], mp: 4 },
    href: '/catalog?type=ip&feat=ai&mp=4',
    hint: 'IP, от 4 Мп, видит людей и машины',
  },
] as const

export async function getScenarioProducts() {
  const all = await getCatalogItems()
  return SCENARIOS.map((s) => {
    const q = s.query as Partial<CatalogQuery>
    const items = all
      .filter((p) => p.inStock && p.img && !p.kind && matches(p, q))
      .sort((a, b) => a.price - b.price)
    // entry, mid and advanced — skipping the extreme high end
    const at = (q: number) => items[Math.min(items.length - 1, Math.floor(items.length * q))]
    const pick = items.length <= 3 ? items : [...new Set([at(0), at(0.4), at(0.75)])]
    return { key: s.key, total: items.length, items: pick }
  })
}
