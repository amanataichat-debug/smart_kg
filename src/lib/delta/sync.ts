import type { Payload, RequiredDataFromCollectionSlug } from 'payload'
import { DELTA_ORIGIN, parseListing, parseProduct, slugFromDeltaUrl, type DeltaListingItem } from './parse'
import {
  detectBrand,
  detectCameraType,
  detectFeatures,
  detectFormFactor,
  detectLens,
  detectMegapixels,
  type CameraType,
} from './classify'
import { revalidateSite } from '../revalidate'

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

export type SyncOptions = {
  /** How many new products may be fetched in detail in one run (Vercel time limits). */
  maxDetails?: number
  /** Pause between requests to Delta.kg, ms. */
  delayMs?: number
  /** Max photos per product. */
  maxImages?: number
  log?: (msg: string) => void
}

export type SyncResult = {
  startedAt: string
  finishedAt: string
  listed: number
  created: number
  updated: number
  priceChanged: number
  missing: number
  detailsPending: number
  skippedNoPrice?: number
  errors: string[]
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
// A fresh object per call: Payload and the storage plugin keep per-request state in `context`
// (e.g. the file being uploaded), so sharing one object makes later uploads silently skip storage.
const ctx = () => ({ skipRevalidate: true })

async function fetchText(url: string, attempt = 1): Promise<string> {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'ru-RU,ru;q=0.9', Accept: 'text/html' },
    signal: AbortSignal.timeout(30_000),
  })
  if (!res.ok) {
    if (attempt < 3 && res.status >= 500) {
      await sleep(1500 * attempt)
      return fetchText(url, attempt + 1)
    }
    throw new Error(`${res.status} ${url}`)
  }
  return res.text()
}

async function fetchImage(url: string) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30_000) })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  const data = Buffer.from(await res.arrayBuffer())
  const mimetype = res.headers.get('content-type')?.split(';')[0] || 'image/jpeg'
  const name = decodeURIComponent(url.split('/').pop() || 'photo.jpg')
  return { data, mimetype, name, size: data.length }
}

export function computePrice(deltaPrice: number, markupPercent = 0, roundTo = 10) {
  const raw = deltaPrice * (1 + (markupPercent || 0) / 100)
  const step = roundTo && roundTo > 0 ? roundTo : 1
  return Math.round(raw / step) * step
}

const listingUrl = (base: string, page: number) => {
  const root = base.split('?')[0].replace(/\/?$/, '/')
  return `${page > 1 ? `${root}page-${page}/` : root}?items_per_page=96`
}

export async function syncDelta(payload: Payload, opts: SyncOptions = {}): Promise<SyncResult> {
  const { maxDetails = Infinity, delayMs = 1000, maxImages = 4, log = () => {} } = opts
  const result: SyncResult = {
    startedAt: new Date().toISOString(),
    finishedAt: '',
    listed: 0,
    created: 0,
    updated: 0,
    priceChanged: 0,
    missing: 0,
    detailsPending: 0,
    errors: [],
  }

  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  const markup = Number(settings.markupPercent ?? 0)
  const roundTo = Number(settings.roundTo ?? 10)

  const { docs: categories } = await payload.find({
    collection: 'categories',
    where: { deltaUrl: { exists: true } },
    limit: 50,
    depth: 0,
  })
  const withUrl = categories.filter((c) => c.deltaUrl?.startsWith(DELTA_ORIGIN))
  if (!withUrl.length) {
    result.errors.push('Ни у одной категории не указан раздел Delta.kg')
    result.finishedAt = new Date().toISOString()
    return result
  }

  // category for each camera type (a Wi-Fi camera listed under "IP" goes to the Wi-Fi category)
  const categoryByType = new Map<CameraType, number>()
  for (const c of categories) {
    if (c.deltaType && !categoryByType.has(c.deltaType as CameraType)) categoryByType.set(c.deltaType as CameraType, c.id)
  }

  // 1. Crawl listings
  const listed = new Map<string, { item: DeltaListingItem; categoryId: number; type: CameraType }>()
  const noPrice = new Set<string>()
  let crawlComplete = true
  for (const cat of withUrl) {
    let page = 1
    let last = 1
    do {
      const url = listingUrl(cat.deltaUrl!, page)
      try {
        const html = await fetchText(url)
        const { items, lastPage } = parseListing(html)
        last = lastPage
        log(`${cat.title}: страница ${page}/${last}, товаров ${items.length}`)
        for (const item of items) {
          if (!item.sku || listed.has(item.sku)) continue
          if (!item.price) {
            noPrice.add(item.sku)
            continue
          }
          const type = detectCameraType(item.title, (cat.deltaType as CameraType) || 'ip')
          listed.set(item.sku, { item, type, categoryId: categoryByType.get(type) ?? cat.id })
        }
      } catch (e) {
        crawlComplete = false
        result.errors.push(`Не загрузилась страница ${url}: ${(e as Error).message}`)
      }
      page++
      await sleep(delayMs)
    } while (page <= last)
  }
  for (const sku of listed.keys()) noPrice.delete(sku)
  result.listed = listed.size
  result.skippedNoPrice = noPrice.size

  // 2. Brands cache
  const brandIds = new Map<string, number>()
  const { docs: brands } = await payload.find({ collection: 'brands', limit: 200, depth: 0 })
  for (const b of brands) brandIds.set(String(b.slug), b.id)
  const brandFor = async (title: string) => {
    const b = detectBrand(title)
    if (!b) return undefined
    if (!brandIds.has(b.slug)) {
      const created = await payload.create({
        collection: 'brands',
        data: { name: b.name, slug: b.slug },
        context: ctx(),
      })
      brandIds.set(b.slug, created.id)
    }
    return brandIds.get(b.slug)
  }

  // 3. Upsert products
  let detailsFetched = 0
  for (const { item, categoryId, type } of listed.values()) {
    try {
      const existing = (
        await payload.find({ collection: 'products', where: { sku: { equals: item.sku } }, limit: 1, depth: 0 })
      ).docs[0]

      const price = item.price ? computePrice(item.price, markup, roundTo) : undefined
      // new, or left without photos (e.g. an upload failed) — unless staff locked the content.
      // (Not "no specs": some Delta pages have none, and re-reading them every run would eat the batch.)
      const needsDetails = !existing || (!existing.lockContent && !(existing.images as unknown[] | undefined)?.length)

      if (needsDetails && detailsFetched >= maxDetails) {
        result.detailsPending++
        if (!existing) continue
      }

      if (needsDetails && detailsFetched < maxDetails) {
        detailsFetched++
        const details = parseProduct(await fetchText(item.url), item.url)
        await sleep(delayMs)

        const imageUrls = (details.images.length ? details.images : item.image ? [item.image] : []).slice(0, maxImages)
        const lockContent = Boolean(existing?.lockContent)
        const imageIds: (number)[] = []
        if (!lockContent && !(existing?.images as unknown[] | undefined)?.length) {
          for (const src of imageUrls) {
            try {
              const file = await fetchImage(src)
              const media = await payload.create({
                collection: 'media',
                data: { alt: details.title || item.title },
                file,
                context: ctx(),
              })
              imageIds.push(media.id)
            } catch (e) {
              result.errors.push(`Фото ${src}: ${(e as Error).message}`)
            }
          }
        }

        const title = details.title || item.title
        const data = {
          sku: item.sku,
          deltaUrl: item.url,
          deltaPrice: item.price ?? details.price ?? undefined,
          syncedAt: new Date().toISOString(),
          missingAtDelta: false,
          inStock: details.stockText ? details.inStock : true,
          ...(existing?.lockPrice ? {} : { price: price ?? (details.price ? computePrice(details.price, markup, roundTo) : undefined) }),
          ...(lockContent
            ? {}
            : {
                title,
                category: categoryId,
                brand: await brandFor(title),
                cameraType: type,
                formFactor: detectFormFactor(title),
                megapixels: detectMegapixels(title, details.specs) ?? undefined,
                lens: detectLens(title) ?? undefined,
                features: detectFeatures(title, details.specs, details.bullets),
                bullets: details.bullets.map((text) => ({ text })),
                specs: details.specs,
                ...(imageIds.length ? { images: imageIds } : {}),
              }),
        }

        if (existing) {
          await payload.update({ collection: 'products', id: existing.id, data, context: ctx() })
          result.updated++
        } else {
          await payload.create({
            collection: 'products',
            data: { ...data, title, slug: slugFromDeltaUrl(item.url) || undefined, generateSlug: false } as RequiredDataFromCollectionSlug<'products'>,
            context: ctx(),
          })
          result.created++
          log(`+ ${title}`)
        }
        continue
      }

      // price / availability refresh only
      if (existing) {
        const data: Record<string, unknown> = {
          deltaPrice: item.price ?? existing.deltaPrice,
          deltaUrl: item.url,
          syncedAt: new Date().toISOString(),
          missingAtDelta: false,
        }
        if (existing.missingAtDelta) data.inStock = true
        if (!existing.lockPrice && price && price !== existing.price) {
          data.price = price
          result.priceChanged++
        }
        await payload.update({ collection: 'products', id: existing.id, data, context: ctx() })
        result.updated++
      }
    } catch (e) {
      result.errors.push(`${item.title}: ${(e as Error).message}`)
    }
  }

  // 4. Products that disappeared from Delta (only when every listing page loaded)
  if (crawlComplete && listed.size > 0) {
    const { docs: synced } = await payload.find({
      collection: 'products',
      where: { and: [{ deltaUrl: { exists: true } }, { missingAtDelta: { not_equals: true } }] },
      limit: 5000,
      depth: 0,
      select: { sku: true },
    })
    for (const p of synced) {
      if (p.sku && !listed.has(p.sku)) {
        await payload.update({
          collection: 'products',
          id: p.id,
          data: { missingAtDelta: true, inStock: false },
          context: ctx(),
        })
        result.missing++
      }
    }
  }

  result.finishedAt = new Date().toISOString()
  await payload.updateGlobal({ slug: 'site-settings', data: { lastSync: result }, context: ctx() })
  await revalidateSite()
  log(
    `Готово: найдено ${result.listed}, новых ${result.created}, обновлено ${result.updated}, цена изменилась у ${result.priceChanged}, пропало ${result.missing}, ждут загрузки ${result.detailsPending}, ошибок ${result.errors.length}`,
  )
  return result
}
