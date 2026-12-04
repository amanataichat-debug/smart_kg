'use client'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useCallback, useDeferredValue, useMemo } from 'react'
import { CatalogSidebar, CatalogToolbar, type SetParams } from './CatalogFilters'
import { ProductCard } from './ProductCard'
import { catalogTitle, PAGE_SIZE, parseCatalogQuery, queryCatalog, type CatalogItem } from '@/lib/catalog'

type Props = {
  items: CatalogItem[]
  categories: { slug: string; title: string }[]
  brands: { slug: string; name: string }[]
}

/**
 * The whole catalog lives in the browser: filters, search and sorting change the URL with history.pushState
 * and re-filter instantly, without a trip to the server.
 */
export function CatalogApp(props: Props) {
  const sp = useSearchParams()
  return <CatalogView {...props} search={sp.toString()} />
}

export function CatalogView({ items, categories, brands, search }: Props & { search: string }) {
  const pathname = usePathname()
  const deferred = useDeferredValue(search)
  const q = useMemo(() => parseCatalogQuery(new URLSearchParams(deferred)), [deferred])
  const { items: shown, total, hasMore, facets } = useMemo(() => queryCatalog(items, q), [items, q])
  const title = catalogTitle(q, categories, brands)

  const setParams = useCallback<SetParams>(
    (patch, opts = {}) => {
      const next = new URLSearchParams(window.location.search)
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === '') next.delete(k)
        else next.set(k, v)
      }
      if (!opts.keepPage) next.delete('page')
      const url = `${pathname}${next.size ? `?${next.toString().replace(/%2C/g, ',')}` : ''}`
      window.history[opts.replace ? 'replaceState' : 'pushState'](null, '', url)
    },
    [pathname],
  )

  return (
    <>
      <h1 className="display mt-3 text-[clamp(30px,8.4vw,40px)] font-[660] md:text-[64px]">{title}</h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-12">
        <CatalogSidebar facets={facets} q={q} setParams={setParams} />
        <div className="min-w-0">
          <CatalogToolbar total={total} facets={facets} q={q} setParams={setParams} />
          {shown.length ? (
            <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-9 min-[400px]:gap-x-4 md:grid-cols-3">
              {shown.map((p, i) => (
                <ProductCard key={p.id} p={p} priority={i < 4} />
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-[var(--radius-photo)] bg-panel px-6 py-16 text-center">
              <h2 className="display text-[26px] font-[640]">Таких камер нет</h2>
              <p className="mx-auto mt-3 max-w-[40ch] text-steel">
                Уберите часть фильтров или напишите нам в WhatsApp: подберём похожую модель или привезём под заказ.
              </p>
              <Link href="/catalog" className="btn btn-primary mt-6">
                Показать все камеры
              </Link>
            </div>
          )}
          {hasMore && (
            <div className="mt-12 flex justify-center">
              <button type="button" onClick={() => setParams({ page: String(q.page + 1) }, { replace: true, keepPage: true })} className="btn btn-ghost">
                Показать ещё {Math.min(PAGE_SIZE, total - shown.length)}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
