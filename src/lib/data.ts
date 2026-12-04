import 'server-only'
import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'
import type { Brand, Category, Product, SiteSetting } from '@/payload-types'
import type { CameraType, Feature, FormFactor } from './delta/classify'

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

/** All products visible on the site (≈ a few hundred — filtered in memory for instant facets). */
export const getAllProducts = cache(async (): Promise<Product[]> => {
  const payload = await getClient()
  const settings = await getSettings()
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
  return docs as Product[]
})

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

export type CatalogQuery = {
  type?: CameraType[]
  form?: FormFactor[]
  brand?: string[]
  feat?: Feature[]
  mp?: number
  min?: number
  max?: number
  q?: string
  stock?: boolean
  category?: string
  sort?: 'price' | '-price' | 'new' | 'mp'
  page?: number
}

const list = (v?: string | string[]) =>
  (Array.isArray(v) ? v.join(',') : (v ?? ''))
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

export function parseCatalogQuery(sp: Record<string, string | string[] | undefined>): CatalogQuery {
  const num = (k: string) => {
    const n = Number(Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k])
    return Number.isFinite(n) && n > 0 ? n : undefined
  }
  const str = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]) || undefined
  return {
    type: list(sp.type) as CameraType[],
    form: list(sp.form) as FormFactor[],
    brand: list(sp.brand),
    feat: list(sp.feat) as Feature[],
    mp: num('mp'),
    min: num('min'),
    max: num('max'),
    q: str('q')?.slice(0, 80),
    stock: str('stock') === '1',
    category: str('category'),
    sort: (str('sort') as CatalogQuery['sort']) || 'price',
    page: num('page') ?? 1,
  }
}

const brandOf = (p: Product) => (typeof p.brand === 'object' && p.brand ? (p.brand as Brand) : null)
const categoryOf = (p: Product) => (typeof p.category === 'object' && p.category ? (p.category as Category) : null)

function matches(p: Product, q: CatalogQuery, skip?: keyof CatalogQuery) {
  if (skip !== 'type' && q.type?.length && !q.type.includes(p.cameraType as CameraType)) return false
  if (skip !== 'form' && q.form?.length && !q.form.includes(p.formFactor as FormFactor)) return false
  if (skip !== 'brand' && q.brand?.length && !q.brand.includes(String(brandOf(p)?.slug))) return false
  if (skip !== 'feat' && q.feat?.length && !q.feat.every((f) => (p.features ?? []).includes(f))) return false
  if (skip !== 'mp' && q.mp && !((p.megapixels ?? 0) >= q.mp)) return false
  if (q.min && (p.price ?? 0) < q.min) return false
  if (q.max && (p.price ?? 0) > q.max) return false
  if (q.stock && !p.inStock) return false
  if (q.category && categoryOf(p)?.slug !== q.category) return false
  if (q.q) {
    const needle = q.q.toLowerCase()
    const hay = `${p.title} ${p.sku ?? ''} ${brandOf(p)?.name ?? ''}`.toLowerCase()
    if (!needle.split(/\s+/).every((w) => hay.includes(w))) return false
  }
  return true
}

export const PAGE_SIZE = 24

export async function queryCatalog(q: CatalogQuery) {
  const all = await getAllProducts()
  const filtered = all.filter((p) => matches(p, q))
  const sorted = [...filtered].sort((a, b) => {
    switch (q.sort) {
      case '-price':
        return (b.price ?? 0) - (a.price ?? 0)
      case 'new':
        return String(b.createdAt).localeCompare(String(a.createdAt))
      case 'mp':
        return (b.megapixels ?? 0) - (a.megapixels ?? 0) || (a.price ?? 0) - (b.price ?? 0)
      default:
        return (a.price ?? 0) - (b.price ?? 0)
    }
  })
  const page = Math.max(1, q.page ?? 1)
  const items = sorted.slice(0, page * PAGE_SIZE)

  // facet counts: each facet ignores its own selection
  const count = <T extends string | number>(key: keyof CatalogQuery, get: (p: Product) => T | T[] | null | undefined) => {
    const m = new Map<T, number>()
    for (const p of all) {
      if (!matches(p, q, key)) continue
      const v = get(p)
      for (const x of Array.isArray(v) ? v : v == null ? [] : [v]) m.set(x, (m.get(x) ?? 0) + 1)
    }
    return m
  }
  const brands = new Map<string, { name: string; count: number }>()
  for (const p of all) {
    const b = brandOf(p)
    if (b?.slug && !brands.has(b.slug)) brands.set(b.slug, { name: b.name, count: 0 })
  }
  for (const [slug, n] of count('brand', (p) => brandOf(p)?.slug ?? null)) {
    const b = brands.get(String(slug))
    if (b) b.count = n
  }

  const prices = all.map((p) => p.price ?? 0).filter(Boolean)
  return {
    items,
    total: filtered.length,
    hasMore: sorted.length > items.length,
    page,
    facets: {
      type: count('type', (p) => p.cameraType as string),
      form: count('form', (p) => p.formFactor as string),
      feat: count('feat', (p) => (p.features ?? []) as string[]),
      mp: count('mp', (p) => (p.megapixels ? Math.floor(p.megapixels) : null)),
      brands: [...brands.entries()]
        .map(([slug, b]) => ({ slug, ...b }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
      priceRange: [Math.min(...prices), Math.max(...prices)] as [number, number],
    },
  }
}

export async function getFeatured(limit = 8) {
  const all = await getAllProducts()
  const featured = all.filter((p) => p.featured && p.inStock)
  if (featured.length >= limit) return featured.slice(0, limit)
  // fall back: one popular mid-price model per brand, in stock, with photo
  const picked: Product[] = [...featured]
  const byBrand = new Map<string, Product[]>()
  for (const p of all) {
    if (!p.inStock || !p.images?.length || picked.includes(p)) continue
    const b = String(brandOf(p)?.slug ?? 'other')
    byBrand.set(b, [...(byBrand.get(b) ?? []), p])
  }
  const pools = [...byBrand.values()].map((ps) => ps.filter((p) => (p.megapixels ?? 0) >= 2))
  while (picked.length < limit && pools.some((p) => p.length)) {
    for (const pool of pools) {
      if (picked.length >= limit) break
      const p = pool.splice(Math.floor(pool.length / 3), 1)[0]
      if (p) picked.push(p)
    }
  }
  return picked
}

export async function getCategoryStats() {
  const [all, categories] = await Promise.all([getAllProducts(), getCategories()])
  return categories.map((c) => {
    const items = all.filter((p) => categoryOf(p)?.id === c.id)
    const withPhoto = items.find((p) => p.images?.length && p.inStock && (p.megapixels ?? 0) >= 4) ?? items.find((p) => p.images?.length)
    return {
      category: c,
      count: items.length,
      minPrice: items.length ? Math.min(...items.map((p) => p.price ?? Infinity)) : null,
      cover: withPhoto ?? null,
    }
  })
}

export async function getPtzStats() {
  const all = await getAllProducts()
  const items = all.filter((p) => p.formFactor === 'ptz')
  return {
    count: items.length,
    minPrice: items.length ? Math.min(...items.map((p) => p.price ?? Infinity)) : null,
    cover: items.find((p) => p.images?.length && (p.megapixels ?? 0) >= 4) ?? items.find((p) => p.images?.length) ?? null,
  }
}

export async function getSimilar(product: Product, limit = 4) {
  const all = await getAllProducts()
  const price = product.price ?? 0
  return all
    .filter((p) => p.id !== product.id && p.cameraType === product.cameraType && p.inStock)
    .sort(
      (a, b) =>
        Number(b.formFactor === product.formFactor) - Number(a.formFactor === product.formFactor) ||
        Math.abs((a.price ?? 0) - price) - Math.abs((b.price ?? 0) - price),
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
  const all = await getAllProducts()
  return SCENARIOS.map((s) => {
    const q = s.query as CatalogQuery
    const items = all
      .filter((p) => p.inStock && p.images?.length && matches(p, { ...q }))
      .sort((a, b) => (a.price ?? 0) - (b.price ?? 0))
    // entry, mid and advanced — skipping the extreme high end
    const at = (q: number) => items[Math.min(items.length - 1, Math.floor(items.length * q))]
    const pick = items.length <= 3 ? items : [...new Set([at(0), at(0.4), at(0.75)])]
    return { key: s.key, total: items.length, items: pick }
  })
}
