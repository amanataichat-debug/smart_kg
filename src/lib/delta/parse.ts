import * as cheerio from 'cheerio'

export const DELTA_ORIGIN = 'https://www.delta.kg'

export type DeltaListingItem = {
  deltaId: string
  sku: string
  title: string
  url: string
  price: number | null
  oldPrice: number | null
  image: string | null
}

export type DeltaSpec = { group: string; name: string; value: string }

export type DeltaProduct = {
  deltaId: string
  sku: string
  title: string
  url: string
  price: number | null
  inStock: boolean
  stockText: string
  bullets: string[]
  specs: DeltaSpec[]
  images: string[]
  breadcrumbs: string[]
}

const clean = (s: string | undefined | null) =>
  (s ?? '')
    .replace(/ /g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

export const parsePrice = (s: string | undefined | null): number | null => {
  const digits = clean(s).replace(/[^\d]/g, '')
  if (!digits) return null
  const n = Number(digits)
  return Number.isFinite(n) && n > 0 ? n : null
}

/** Thumbnail URL → full-size image URL. */
export const toDetailedImage = (src: string) =>
  src
    .replace(/^http:\/\//, 'https://')
    .replace(/\/images\/thumbnails\/\d+\/\d+\/detailed\//, '/images/detailed/')

const absolute = (href: string) => {
  if (!href) return href
  if (href.startsWith('//')) return `https:${href}`
  if (href.startsWith('/')) return `${DELTA_ORIGIN}${href}`
  if (href.startsWith('./')) return `${DELTA_ORIGIN}${href.slice(1)}`
  return href.replace(/^http:\/\//, 'https://')
}

/** Parses a category listing page (CS-Cart compact list). */
export function parseListing(html: string): { items: DeltaListingItem[]; lastPage: number } {
  const $ = cheerio.load(html)
  const items: DeltaListingItem[] = []
  const seen = new Set<string>()

  $('.ty-compact-list__item').each((_, el) => {
    const item = $(el)
    const link = item.find('a.product-title').first()
    const url = absolute(link.attr('href') ?? '')
    const title = clean(link.attr('title') || link.text())
    if (!url || !title || seen.has(url)) return

    const skuEl = item.find('[id^="product_code_"]').first()
    const deltaId = (skuEl.attr('id') ?? '').replace('product_code_', '')
    const sku = clean(skuEl.text())

    const price = parsePrice(item.find('.ty-price .ty-price-num').first().text())
    const oldPrice = parsePrice(item.find('.ty-old-price .ty-price-num, .ty-list-price .ty-price-num').first().text())
    const img = item.find('img.ty-pict').first().attr('src')

    seen.add(url)
    items.push({
      deltaId,
      sku: sku || deltaId,
      title,
      url,
      price,
      oldPrice: oldPrice && price && oldPrice > price ? oldPrice : null,
      image: img ? toDetailedImage(absolute(img)) : null,
    })
  })

  let lastPage = 1
  $('a[href*="/page-"]').each((_, el) => {
    const m = ($(el).attr('href') ?? '').match(/\/page-(\d+)\//)
    if (m) lastPage = Math.max(lastPage, Number(m[1]))
  })

  return { items, lastPage }
}

/** Parses a product page. */
export function parseProduct(html: string, url: string): DeltaProduct {
  const $ = cheerio.load(html)
  const form = $('form[name^="product_form_"]').first()
  const deltaId = (form.attr('name') ?? '').replace('product_form_', '')

  const title =
    clean($('h1').first().text()) || clean($('.ty-product-bigpicture meta[itemprop="name"]').attr('content'))
  const sku =
    clean($(`#product_code_${deltaId}`).text()) ||
    clean($('.ty-product-bigpicture meta[itemprop="sku"]').attr('content')) ||
    deltaId

  const price = parsePrice($(`#sec_discounted_price_${deltaId}`).text())

  const stockText =
    clean($(`#in_stock_info_${deltaId}`).text()) ||
    clean($('.ty-qty-out-of-stock').first().text()) ||
    ''
  const inStock = /в наличии/i.test(stockText) && !/нет в наличии/i.test(stockText)

  // Collapsible sections: "Описание", "Характеристики"
  let bullets: string[] = []
  const specs: DeltaSpec[] = []
  $('.descriptionsALL .service-collapse').each((_, el) => {
    const section = $(el)
    const name = clean(section.find('.service-title').first().text()).toLowerCase()
    const body = section.find('.containerText').first()

    if (name.startsWith('описание')) {
      const raw = body.html() ?? ''
      bullets = raw
        .split(/<br\s*\/?>|<\/p>|<\/li>/i)
        .map((part) => clean(cheerio.load(part).text()))
        .filter((t) => t.length > 2)
    }

    if (name.startsWith('характеристики')) {
      let group = ''
      body.find('tr').each((__, tr) => {
        const row = $(tr)
        const header = row.find('td.table-header')
        if (header.length) {
          group = clean(header.text())
          return
        }
        const cells = row.find('td')
        if (cells.length < 2) return
        const key = clean($(cells[0]).text()).replace(/\s*:\s*$/, '')
        // keep line breaks inside values
        const valueHtml = $(cells[1]).html() ?? ''
        const value = valueHtml
          .split(/<br\s*\/?>/i)
          .map((p) => clean(cheerio.load(p).text()))
          .filter(Boolean)
          .join('\n')
        if (key && value) specs.push({ group: prettifyGroup(group), name: key, value })
      })
    }
  })

  // Images: product gallery only (not the "similar products" blocks)
  const images = new Set<string>()
  const gallery = $('.ty-product-bigpicture').first()
  gallery.find('a.cm-image-previewer, a[href*="/images/detailed/"]').each((_, el) => {
    const href = $(el).attr('href')
    if (href && /\/images\/detailed\//.test(href)) images.add(toDetailedImage(absolute(href)))
  })
  gallery.find('img').each((_, el) => {
    const src = $(el).attr('data-src') || $(el).attr('src')
    if (src && /\/images\/(thumbnails\/\d+\/\d+\/)?detailed\//.test(src)) images.add(toDetailedImage(absolute(src)))
  })
  const ogImage = $('meta[property="og:image"]').attr('content')
  if (!images.size && ogImage && /\/images\/detailed\//.test(ogImage)) images.add(toDetailedImage(absolute(ogImage)))

  const breadcrumbs: string[] = []
  $('.ty-breadcrumbs a').each((_, el) => {
    const t = clean($(el).text())
    if (t && t !== 'Главная' && breadcrumbs[breadcrumbs.length - 1] !== t) breadcrumbs.push(t)
  })

  return {
    deltaId,
    sku,
    title,
    url,
    price,
    inStock,
    stockText,
    bullets,
    specs,
    images: [...images],
    breadcrumbs,
  }
}

/** "КАМЕРА И ИЗОБРАЖЕНИЕ" → "Камера и изображение" */
function prettifyGroup(group: string) {
  if (!group) return 'Основные'
  const lower = group.toLocaleLowerCase('ru')
  return lower.charAt(0).toLocaleUpperCase('ru') + lower.slice(1)
}

/** "https://www.delta.kg/ip-kamera-bullet-hilook-.../" → "ip-kamera-bullet-hilook-..." */
export function slugFromDeltaUrl(url: string) {
  const path = url.replace(/^https?:\/\/[^/]+\//, '').replace(/\/$/, '').split('/').pop() ?? ''
  return path
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120)
}
