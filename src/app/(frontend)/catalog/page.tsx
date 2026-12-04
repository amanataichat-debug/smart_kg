import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { CatalogSidebar, CatalogToolbar } from '@/components/catalog/CatalogFilters'
import { ProductCard } from '@/components/catalog/ProductCard'
import { CAMERA_TYPE_LABELS, FORM_FACTOR_LABELS, type CameraType, type FormFactor } from '@/lib/delta/classify'
import { getCategories, parseCatalogQuery, queryCatalog } from '@/lib/data'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

async function titleFor(sp: Record<string, string | string[] | undefined>) {
  const q = parseCatalogQuery(sp)
  if (q.category) {
    const cats = await getCategories()
    const c = cats.find((x) => x.slug === q.category)
    if (c) return c.title
  }
  if (q.type?.length === 1 && !q.form?.length) {
    return { ip: 'IP-камеры', wifi: 'Wi-Fi камеры', analog: 'Аналоговые камеры' }[q.type[0] as CameraType] ?? CAMERA_TYPE_LABELS[q.type[0]]
  }
  if (q.form?.length === 1 && !q.type?.length) return `${FORM_FACTOR_LABELS[q.form[0] as FormFactor]} камеры`
  return 'Камеры видеонаблюдения'
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const title = await titleFor(await searchParams)
  return { title, description: `${title}: цены, характеристики и наличие. Заказ в WhatsApp, монтаж в Бишкеке.` }
}

export default async function CatalogPage({ searchParams }: Props) {
  const sp = await searchParams
  const q = parseCatalogQuery(sp)
  const [{ items, total, hasMore, page, facets }, title] = await Promise.all([queryCatalog(q), titleFor(sp)])

  const serialFacets = {
    type: [...facets.type.entries()],
    form: [...facets.form.entries()],
    feat: [...facets.feat.entries()],
    mp: [...facets.mp.entries()],
    brands: facets.brands,
    priceRange: facets.priceRange,
  }
  const nextParams = new URLSearchParams()
  for (const [k, v] of Object.entries(sp)) if (typeof v === 'string' && k !== 'page') nextParams.set(k, v)
  nextParams.set('page', String(page + 1))

  return (
    <div className="container-x pb-24 pt-8 md:pt-12">
      <nav aria-label="Хлебные крошки" className="text-[14px] text-steel">
        <Link href="/" className="hover:text-lens">Главная</Link> <span aria-hidden>/</span> Каталог
      </nav>
      <h1 className="display mt-3 text-[clamp(30px,8.4vw,40px)] font-[660] md:text-[64px]">{title}</h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-12">
        <Suspense>
          <CatalogSidebar facets={serialFacets} />
        </Suspense>
        <div>
          <Suspense>
            <CatalogToolbar total={total} facets={serialFacets} />
          </Suspense>
          {items.length ? (
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3">
              {items.map((p, i) => (
                <ProductCard key={p.id} p={p} priority={i < 3} />
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-[var(--radius-photo)] bg-panel px-6 py-16 text-center">
              <h2 className="display text-[26px] font-[640]">Таких камер нет</h2>
              <p className="mx-auto mt-3 max-w-[40ch] text-steel">
                Уберите часть фильтров или напишите нам в WhatsApp — подберём похожую модель или привезём под заказ.
              </p>
              <Link href="/catalog" className="btn btn-primary mt-6">Показать все камеры</Link>
            </div>
          )}
          {hasMore && (
            <div className="mt-12 flex justify-center">
              <Link href={`/catalog?${nextParams}`} scroll={false} className="btn btn-ghost">
                Показать ещё {Math.min(24, total - items.length)}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
