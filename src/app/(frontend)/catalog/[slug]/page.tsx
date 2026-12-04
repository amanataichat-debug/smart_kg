import { Check, Phone, Truck, Wrench } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BuyBox } from '@/components/catalog/BuyBox'
import { Gallery, type GalleryItem } from '@/components/catalog/Gallery'
import { ProductCard } from '@/components/catalog/ProductCard'
import type { Brand, Category, Media } from '@/payload-types'
import { CAMERA_TYPE_LABELS, FEATURE_LABELS, FORM_FACTOR_LABELS, type CameraType, type Feature, type FormFactor } from '@/lib/delta/classify'
import { accessoryKind } from '@/lib/catalog'
import { getCatalogItems, getProduct, getSettings, getSimilar } from '@/lib/data'
import { formatPrice, telHref } from '@/lib/format'
import { imageSrc, isMedia } from '@/lib/media'

export const revalidate = 300

// every camera page is built ahead of time, so the first visit is as fast as the next; new cameras render on first visit
export async function generateStaticParams() {
  try {
    const items = await getCatalogItems()
    return items.map((p) => ({ slug: p.slug }))
  } catch {
    return []
  }
}

type Props = { params: Promise<{ slug: string }> }

const base = () => process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug)
  if (!p) return {}
  const img = (p.images ?? []).find(isMedia)
  return {
    title: p.title,
    description: `${p.title} — ${formatPrice(p.price)}. ${p.bullets?.[0]?.text ?? ''} Заказ в WhatsApp, монтаж в Бишкеке.`.slice(0, 300),
    openGraph: { images: img ? [{ url: imageSrc(img, 'large') ?? '' }] : undefined },
    alternates: { canonical: `/catalog/${p.slug}` },
  }
}

const youtubeId = (url?: string | null) => url?.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1]

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  const [p, s] = await Promise.all([getProduct(slug), getSettings()])
  if (!p) notFound()
  const similar = await getSimilar(p)

  const brand = typeof p.brand === 'object' ? (p.brand as Brand | null) : null
  const category = typeof p.category === 'object' ? (p.category as Category | null) : null
  const images = (p.images ?? []).filter(isMedia) as Media[]
  const gallery: GalleryItem[] = images.map((m) => ({ kind: 'image', src: imageSrc(m, 'large') ?? '', alt: m.alt || p.title }))
  const video = isMedia(p.video) ? p.video : null
  if (video?.url) gallery.push({ kind: 'video', src: video.url })
  const yt = youtubeId(p.videoUrl)
  if (yt) gallery.push({ kind: 'youtube', id: yt })

  const kind = accessoryKind(p.title)
  const keySpecs = [
    kind ? { k: 'Тип', v: kind } : p.cameraType && { k: 'Тип', v: CAMERA_TYPE_LABELS[p.cameraType as CameraType] },
    p.formFactor && p.formFactor !== 'other' && { k: 'Корпус', v: FORM_FACTOR_LABELS[p.formFactor as FormFactor] },
    p.megapixels && { k: 'Разрешение', v: `${p.megapixels} Мп` },
    p.lens && { k: 'Объектив', v: p.lens },
  ].filter(Boolean) as { k: string; v: string }[]

  const groups = new Map<string, { name: string; value: string }[]>()
  for (const sp of p.specs ?? []) {
    const g = sp.group || 'Основные'
    groups.set(g, [...(groups.get(g) ?? []), { name: sp.name, value: sp.value }])
  }

  const url = `${base()}/catalog/${p.slug}`
  const cover = images[0]
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.title,
    sku: p.sku ?? undefined,
    brand: brand ? { '@type': 'Brand', name: brand.name } : undefined,
    image: images.map((m) => `${base()}${imageSrc(m, 'large')}`),
    description: p.bullets?.map((b) => b.text).join('. '),
    offers: {
      '@type': 'Offer',
      priceCurrency: 'KGS',
      price: p.price,
      availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/BackOrder',
      url,
    },
  }

  return (
    <div className="pb-28 md:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="container-x pt-6 md:pt-10">
        <nav aria-label="Хлебные крошки" className="flex flex-wrap gap-x-1.5 text-[14px] text-steel">
          <Link href="/" className="hover:text-lens">Главная</Link>
          <span aria-hidden>/</span>
          <Link href="/catalog" className="hover:text-lens">Каталог</Link>
          {category && (
            <>
              <span aria-hidden>/</span>
              <Link href={`/catalog?category=${category.slug}`} className="hover:text-lens">{category.title}</Link>
            </>
          )}
        </nav>

        <div className="mt-6 grid gap-10 md:grid-cols-2 md:gap-8 lg:gap-16">
          <Gallery items={gallery} title={p.title} />

          <div>
            {brand && (
              <Link href={`/catalog?brand=${brand.slug}`} className="text-[15px] font-[560] text-steel hover:text-lens">
                {brand.name}
              </Link>
            )}
            <h1 className="display mt-2 text-[24px] font-[640] leading-[1.15] [overflow-wrap:anywhere] md:text-[26px] lg:text-[32px]">{p.title}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px]">
              {p.sku && <span className="text-steel">Артикул {p.sku}</span>}
              <span className={p.inStock ? 'flex items-center gap-1.5 text-wa' : 'text-steel'}>
                {p.inStock ? (
                  <>
                    <Check className="size-4" aria-hidden /> В наличии
                  </>
                ) : (
                  'Под заказ, 3–7 дней'
                )}
              </span>
            </div>

            {keySpecs.length > 0 && (
              <dl
                className={`mt-7 grid gap-px overflow-hidden rounded-[16px] bg-line ${
                  {
                    1: 'grid-cols-1',
                    2: 'grid-cols-2',
                    3: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-2 xl:grid-cols-3',
                    4: 'grid-cols-2 sm:grid-cols-4 md:grid-cols-2 xl:grid-cols-4',
                  }[keySpecs.length]
                }`}
              >
                {keySpecs.map((k, i) => (
                  <div
                    key={k.k}
                    // with three cells in a two-column grid the last one takes the full row, so no empty grey cell is left
                    className={`min-w-0 bg-panel px-4 py-3 ${keySpecs.length === 3 && i === 2 ? 'col-span-2 sm:col-span-1 md:col-span-2 xl:col-span-1' : ''}`}
                  >
                    <dt className="text-[13px] text-steel">{k.k}</dt>
                    <dd className="mt-0.5 text-[15px] font-[560] leading-snug">{k.v}</dd>
                  </div>
                ))}
              </dl>
            )}

            {(p.features?.length ?? 0) > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2" aria-label="Возможности">
                {(p.features as Feature[]).map((f) => (
                  <li key={f} className="chip bg-panel text-lens">{FEATURE_LABELS[f]}</li>
                ))}
              </ul>
            )}

            <div className="mt-8">
              {p.oldPrice && p.oldPrice > (p.price ?? 0) ? (
                <div className="price text-[17px] text-steel line-through">{formatPrice(p.oldPrice)}</div>
              ) : null}
              <div className="price text-[40px] font-[680] leading-none md:text-[48px]">{formatPrice(p.price)}</div>
            </div>

            <BuyBox
              item={{ id: p.id, slug: p.slug ?? '', title: p.title, sku: p.sku, price: p.price ?? 0, image: imageSrc(cover, 'card') }}
              url={url}
              whatsapp={s.whatsapp}
              siteName={s.siteName ?? undefined}
            />

            <ul className="mt-8 space-y-3 border-t border-line pt-6 text-[15px]">
              <li className="flex gap-3">
                <Wrench className="mt-0.5 size-5 shrink-0 text-steel" aria-hidden />
                <span>
                  Установим под ключ. <Link href="/montazh" className="underline decoration-line decoration-2 underline-offset-4 hover:decoration-lens">Как проходит монтаж</Link>
                </span>
              </li>
              <li className="flex gap-3">
                <Truck className="mt-0.5 size-5 shrink-0 text-steel" aria-hidden />
                Доставка по Бишкеку в день заказа, в регионы — транспортной компанией.
              </li>
              {s.phone && (
                <li className="flex gap-3">
                  <Phone className="mt-0.5 size-5 shrink-0 text-steel" aria-hidden />
                  <span>
                    Нужна консультация? <a href={telHref(s.phone)} className="font-[560]">{s.phone}</a>
                  </span>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      {((p.bullets?.length ?? 0) > 0 || groups.size > 0) && (
        <section className="container-x mt-20 grid gap-12 md:mt-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16" aria-label="Описание и характеристики">
          {(p.bullets?.length ?? 0) > 0 && (
            <div>
              <h2 className="display text-[30px] font-[640] md:text-[40px]">Описание</h2>
              {p.shortDescription && <p className="mt-5 text-[17px]">{p.shortDescription}</p>}
              <ul className="mt-6 space-y-3.5 text-[16px] leading-relaxed">
                {p.bullets!.map((b) => (
                  <li key={b.id ?? b.text} className="flex gap-3">
                    <span className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-rec" aria-hidden />
                    {b.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {groups.size > 0 && (
            <div>
              <h2 className="display text-[30px] font-[640] md:text-[40px]">Характеристики</h2>
              <div className="mt-6 space-y-8">
                {[...groups.entries()].map(([g, rows], gi) => (
                  <details key={g} open={gi < 3} className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between border-b-2 border-lens pb-2 text-[17px] font-[600]">
                      {g}
                      <span className="text-steel transition-transform group-open:rotate-180" aria-hidden>▾</span>
                    </summary>
                    <dl>
                      {rows.map((r, i) => (
                        <div key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-b border-line py-3 text-[15px]">
                          <dt className="text-steel">{r.name}</dt>
                          <dd className="whitespace-pre-line">{r.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {similar.length > 0 && (
        <section className="container-x py-20 md:py-28" aria-labelledby="similar-title">
          <h2 id="similar-title" className="display text-[30px] font-[640] md:text-[40px]">Похожие камеры</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
            {similar.map((x) => (
              <ProductCard key={x.id} p={x} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
