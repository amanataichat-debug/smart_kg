import clsx from 'clsx'
import Image from 'next/image'
import Link from 'next/link'
import type { CatalogItem } from '@/lib/catalog'
import { formatPrice, plural } from '@/lib/format'

type Tile = {
  href: string
  title: string
  tagline?: string | null
  count: number
  minPrice: number | null
  cover: CatalogItem | null
}

/**
 * Text keeps the left column and the photo the right one, so the photo never covers the price,
 * whatever the screen width or the length of the category name.
 */
function TileCard({ t, size }: { t: Tile; size: 'xl' | 'wide' | 'sm' }) {
  return (
    <Link
      href={t.href}
      className={clsx(
        'group relative grid grid-rows-[auto_auto_1fr] gap-x-3 overflow-hidden rounded-[var(--radius-photo)] bg-panel p-5 transition-[box-shadow,transform] duration-300 hover:shadow-[0_20px_50px_-30px_rgba(13,27,42,.5)] active:scale-[0.99] md:p-8',
        size === 'xl' && 'grid-cols-[minmax(0,1fr)_56%] sm:col-span-2 lg:row-span-2 lg:min-h-[560px] lg:grid-cols-[minmax(0,1fr)_66%]',
        size === 'wide' && 'grid-cols-[minmax(0,1fr)_46%] sm:col-span-2 sm:grid-cols-[minmax(0,1fr)_38%]',
        size === 'sm' && 'grid-cols-[minmax(0,1fr)_46%]',
      )}
    >
      <h3
        className={clsx(
          'display col-span-2 row-start-1 font-[640]',
          size === 'xl' ? 'text-[34px] md:text-[48px]' : 'text-[24px] min-[400px]:text-[26px] md:text-[30px]',
        )}
      >
        {t.title}
      </h3>
      {t.tagline && <p className="col-span-2 row-start-2 mt-2 max-w-[30ch] text-[15px] leading-snug text-steel">{t.tagline}</p>}
      <div className="col-start-1 row-start-3 mt-5 flex flex-col self-end text-[15px] leading-snug">
        <span className="font-[560]">
          {t.count} {plural(t.count, ['модель', 'модели', 'моделей'])}
        </span>
        {t.minPrice != null && <span className="whitespace-nowrap text-steel">от {formatPrice(t.minPrice)}</span>}
      </div>
      {t.cover?.img && (
        <div className="relative col-start-2 row-start-3 -mb-2 -mr-2 mt-3 aspect-square self-end md:-mb-4 md:-mr-4">
          <Image
            src={t.cover.img}
            alt=""
            fill
            sizes={size === 'xl' ? '(min-width: 1024px) 30vw, 55vw' : '(min-width: 1024px) 14vw, 45vw'}
            className="pointer-events-none object-contain object-right-bottom transition-transform duration-700 ease-[var(--ease-out-quart)] group-hover:-translate-y-1 group-hover:scale-[1.04]"
          />
        </div>
      )}
    </Link>
  )
}

export function CategoryGrid({ tiles }: { tiles: Tile[] }) {
  const [first, second, ...rest] = tiles
  return (
    <section className="container-x py-20 md:py-28" aria-labelledby="cat-title">
      <div className="flex items-end justify-between gap-6">
        <h2 id="cat-title" className="display text-[36px] font-[640] md:text-[56px]">
          Каталог камер
        </h2>
        <Link
          href="/catalog"
          className="hidden text-[16px] font-[560] underline decoration-line decoration-2 underline-offset-[6px] hover:decoration-lens sm:block"
        >
          Весь каталог
        </Link>
      </div>
      <div className="mt-10 grid gap-3 sm:grid-cols-2 md:mt-14 md:gap-4 lg:grid-cols-4 lg:grid-rows-2">
        {first && <TileCard t={first} size="xl" />}
        {second && <TileCard t={second} size="wide" />}
        {rest.map((t) => (
          <TileCard key={t.href} t={t} size="sm" />
        ))}
      </div>
    </section>
  )
}
