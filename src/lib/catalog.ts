/**
 * Catalog data and filtering shared by the server (static pages) and the browser (instant filters).
 * Keep this file free of server-only imports.
 */
import type { Brand, Category, Product } from '@/payload-types'
import { CAMERA_TYPE_LABELS, FORM_FACTOR_LABELS, type CameraType, type Feature, type FormFactor } from './delta/classify'
import { firstImage, imageSrc } from './media'

/** Slim product used by cards and the catalog: everything a card shows, nothing more. */
export type CatalogItem = {
  id: number
  slug: string
  title: string
  price: number
  oldPrice: number | null
  inStock: boolean
  img: string | null
  imgAlt: string | null
  brand: string | null
  brandName: string | null
  category: string | null
  type: CameraType | null
  /** Non-camera items (solar panel, recorder): shown instead of the camera type. */
  kind: string | null
  form: FormFactor | null
  mp: number | null
  lens: string | null
  feat: Feature[]
  sku: string | null
  created: string
  featured: boolean
}

/** Solar panels and recorders sit in the camera sections on Delta.kg: label them for what they are. */
export function accessoryKind(title: string): string | null {
  if (/камер|camera/i.test(title)) return null
  if (/solar ?panel|солнечн|\bfsp\d/i.test(title)) return 'Солнечная панель'
  if (/регистратор|\b[xnd]vr/i.test(title)) return 'Видеорегистратор'
  if (/кронштейн|bracket|монтажная коробка|junction box/i.test(title)) return 'Кронштейн'
  if (/блок питания|power supply|адаптер питания/i.test(title)) return 'Блок питания'
  return null
}

export function toCatalogItem(p: Product): CatalogItem {
  const img = firstImage(p.images)
  const brand = typeof p.brand === 'object' && p.brand ? (p.brand as Brand) : null
  const category = typeof p.category === 'object' && p.category ? (p.category as Category) : null
  const kind = accessoryKind(p.title)
  return {
    id: p.id,
    slug: p.slug ?? String(p.id),
    title: p.title,
    price: p.price ?? 0,
    oldPrice: p.oldPrice && p.oldPrice > (p.price ?? 0) ? p.oldPrice : null,
    inStock: p.inStock !== false,
    img: imageSrc(img, 'card'),
    imgAlt: img?.alt || null,
    brand: brand?.slug ?? null,
    brandName: brand?.name ?? null,
    category: category?.slug ?? null,
    type: kind ? null : ((p.cameraType as CameraType | null | undefined) ?? null),
    kind,
    form: (p.formFactor as FormFactor | null | undefined) ?? null,
    mp: p.megapixels ?? null,
    lens: p.lens ?? null,
    feat: ((p.features ?? []) as Feature[]).filter(Boolean),
    sku: p.sku ?? null,
    created: String(p.createdAt ?? ''),
    featured: Boolean(p.featured),
  }
}

export function itemChips(p: Pick<CatalogItem, 'mp' | 'lens' | 'form' | 'feat' | 'kind'>) {
  if (p.kind) return [p.kind]
  const chips: string[] = []
  if (p.mp) chips.push(`${p.mp} Мп`)
  if (p.lens) chips.push(p.lens)
  if (p.form && p.form !== 'other') chips.push(p.form === 'cube' ? 'Кубическая' : p.form === 'bulb' ? 'Лампочка' : FORM_FACTOR_LABELS[p.form])
  if (p.feat.includes('color-night')) chips.push('Цветная ночью')
  return chips
}

/** "2.8 мм" → "2.8", "4.0 мм" → "4", "2.8-12 мм" → "zoom" */
export function lensGroup(lens: string | null): string | null {
  if (!lens) return null
  if (/[-–]/.test(lens)) return 'zoom'
  const n = parseFloat(lens.replace(',', '.'))
  return Number.isFinite(n) ? String(n) : null
}

export const LENS_OPTIONS: { value: string; label: string }[] = [
  { value: '2.8', label: '2.8 мм' },
  { value: '3.6', label: '3.6 мм' },
  { value: '4', label: '4 мм' },
  { value: 'zoom', label: 'Зум (вариофокал)' },
]

export type CatalogQuery = {
  type: CameraType[]
  form: FormFactor[]
  brand: string[]
  feat: Feature[]
  lens: string[]
  mp?: number
  min?: number
  max?: number
  q?: string
  stock: boolean
  category?: string
  sort: 'price' | '-price' | 'new' | 'mp'
  page: number
}

type ParamSource = { get(key: string): string | null }

const list = (v: string | null) =>
  (v ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

export function parseCatalogQuery(sp: ParamSource): CatalogQuery {
  const num = (k: string) => {
    const n = Number(sp.get(k))
    return Number.isFinite(n) && n > 0 ? n : undefined
  }
  const sort = sp.get('sort')
  return {
    type: list(sp.get('type')) as CameraType[],
    form: list(sp.get('form')) as FormFactor[],
    brand: list(sp.get('brand')),
    feat: list(sp.get('feat')) as Feature[],
    lens: list(sp.get('lens')),
    mp: num('mp'),
    min: num('min'),
    max: num('max'),
    q: sp.get('q')?.trim().slice(0, 80) || undefined,
    stock: sp.get('stock') === '1',
    category: sp.get('category') || undefined,
    sort: sort === '-price' || sort === 'new' || sort === 'mp' ? sort : 'price',
    page: Math.max(1, Math.floor(num('page') ?? 1)),
  }
}

type FacetKey = 'type' | 'form' | 'brand' | 'feat' | 'lens' | 'mp'

export function matches(p: CatalogItem, q: Partial<CatalogQuery>, skip?: FacetKey) {
  if (skip !== 'type' && q.type?.length && !(p.type && q.type.includes(p.type))) return false
  if (skip !== 'form' && q.form?.length && !(p.form && q.form.includes(p.form))) return false
  if (skip !== 'brand' && q.brand?.length && !(p.brand && q.brand.includes(p.brand))) return false
  if (skip !== 'feat' && q.feat?.length && !q.feat.every((f) => p.feat.includes(f))) return false
  if (skip !== 'lens' && q.lens?.length && !q.lens.includes(lensGroup(p.lens) ?? '')) return false
  if (skip !== 'mp' && q.mp && !((p.mp ?? 0) >= q.mp)) return false
  if (q.min && p.price < q.min) return false
  if (q.max && p.price > q.max) return false
  if (q.stock && !p.inStock) return false
  if (q.category && p.category !== q.category) return false
  if (q.q) {
    const hay = `${p.title} ${p.sku ?? ''} ${p.brandName ?? ''}`.toLowerCase().replace(/,/g, '.')
    if (!q.q.toLowerCase().replace(/,/g, '.').split(/\s+/).every((w) => hay.includes(w))) return false
  }
  return true
}

export const PAGE_SIZE = 24

export type Facets = {
  type: Record<string, number>
  form: Record<string, number>
  feat: Record<string, number>
  lens: Record<string, number>
  mp: [number, number][]
  brands: { slug: string; name: string; count: number }[]
  priceRange: [number, number]
}

export function queryCatalog(all: CatalogItem[], q: CatalogQuery) {
  const filtered = all.filter((p) => matches(p, q))
  const sorted = [...filtered].sort((a, b) => {
    switch (q.sort) {
      case '-price':
        return b.price - a.price
      case 'new':
        return b.created.localeCompare(a.created)
      case 'mp':
        return (b.mp ?? 0) - (a.mp ?? 0) || a.price - b.price
      default:
        return a.price - b.price
    }
  })
  const items = sorted.slice(0, q.page * PAGE_SIZE)

  // facet counts: each facet ignores its own selection
  const count = (key: FacetKey, get: (p: CatalogItem) => string | number | (string | number)[] | null) => {
    const m: Record<string, number> = {}
    for (const p of all) {
      if (!matches(p, q, key)) continue
      const v = get(p)
      for (const x of Array.isArray(v) ? v : v == null ? [] : [v]) m[String(x)] = (m[String(x)] ?? 0) + 1
    }
    return m
  }
  const brandNames = new Map<string, string>()
  for (const p of all) if (p.brand && !brandNames.has(p.brand)) brandNames.set(p.brand, p.brandName ?? p.brand)
  const brandCounts = count('brand', (p) => p.brand)
  const prices = all.map((p) => p.price).filter(Boolean)

  const facets: Facets = {
    type: count('type', (p) => p.type),
    form: count('form', (p) => p.form),
    feat: count('feat', (p) => p.feat),
    lens: count('lens', (p) => lensGroup(p.lens)),
    mp: Object.entries(count('mp', (p) => (p.mp ? Math.floor(p.mp) : null))).map(([k, v]) => [Number(k), v]),
    brands: [...brandNames.entries()]
      .map(([slug, name]) => ({ slug, name, count: brandCounts[slug] ?? 0 }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    priceRange: prices.length ? [Math.min(...prices), Math.max(...prices)] : [0, 0],
  }

  return { items, total: filtered.length, hasMore: sorted.length > items.length, facets }
}

export function catalogTitle(q: CatalogQuery, categories: { slug: string; title: string }[], brands: { slug: string; name: string }[] = []) {
  if (q.category) {
    const c = categories.find((x) => x.slug === q.category)
    if (c) return c.title
  }
  if (q.type.length === 1 && !q.form.length) {
    return { ip: 'IP-камеры', wifi: 'Wi-Fi камеры', analog: 'Аналоговые камеры' }[q.type[0]] ?? CAMERA_TYPE_LABELS[q.type[0]]
  }
  if (q.form.length === 1 && !q.type.length) return `${FORM_FACTOR_LABELS[q.form[0]]} камеры`
  if (q.brand.length === 1) {
    const b = brands.find((x) => x.slug === q.brand[0])
    if (b) return `Камеры ${b.name}`
  }
  return 'Камеры видеонаблюдения'
}
