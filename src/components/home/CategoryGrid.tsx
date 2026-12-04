import clsx from 'clsx'
import Image from 'next/image'
import Link from 'next/link'
import { formatPrice, plural } from '@/lib/format'

type Tile = {
  href: string
  title: string
  tagline?: string | null
  count: number
  minPrice: number | null
  cover: Cover | null
}

type Cover = {
  img: string | null
  crop: { W: number; H: number; x: number; y: number; w: number; h: number } | null
}

const imgSizes = {
  xl: '(min-width: 1024px) 45vw, 90vw',
  wide: '(min-width: 1024px) 25vw, 70vw',
  sm: '(min-width: 1024px) 22vw, 70vw',
}

/**
 * Product photos come with wide white margins. When we know where the product sits in the photo,
 * only that part is shown, scaled to fill the cell (like object-fit: contain, anchored bottom right),
 * so the camera is large and never floats in empty space.
 */
function CoverImage({ cover, size }: { cover: Cover & { img: string }; size: 'xl' | 'wide' | 'sm' }) {
  const fx = 'transition-transform duration-700 ease-[var(--ease-out-quart)] group-hover:-translate-y-1 group-hover:scale-[1.04]'
  const c = cover.crop
  if (!c)
    return (
      <Image
        src={cover.img}
        alt=""
        fill
        sizes={imgSizes[size]}
        className={clsx('pointer-events-none object-contain object-right-bottom', fx)}
      />
    )
  const a = +(c.w / c.h).toFixed(4)
  return (
    <div
      className={clsx('pointer-events-none absolute bottom-0 right-0 origin-bottom-right', fx)}
      style={{ width: `min(100cqw, calc(100cqh * ${a}))`, height: `min(100cqh, calc(100cqw / ${a}))` }}
    >
      <Image
        src={cover.img}
        alt=""
        width={c.W}
        height={c.H}
        sizes={imgSizes[size]}
        // lifts the slightly grey photo backgrounds to the white of the tile
        className="absolute max-w-none [filter:brightness(1.035)_contrast(1.03)]"
        style={{
          width: `${((c.W / c.w) * 100).toFixed(3)}%`,
          height: `${((c.H / c.h) * 100).toFixed(3)}%`,
          left: `${((-c.x / c.w) * 100).toFixed(3)}%`,
          top: `${((-c.y / c.h) * 100).toFixed(3)}%`,
        }}
      />
    </div>
  )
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
        // first column hugs the count and price, the photo takes the rest
        'grid-cols-[auto_minmax(0,1fr)]',
        size === 'xl' && 'sm:col-span-2 lg:row-span-2 lg:min-h-[560px]',
        size === 'wide' && 'sm:col-span-2',
        // narrow desktop tiles: photo on its own row, count and price under it
        size === 'sm' && 'lg:grid-rows-[auto_auto_1fr_auto]',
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
      <div
        className={clsx(
          'col-start-1 row-start-3 mt-5 flex flex-col self-end text-[15px] leading-snug',
          size === 'sm' && 'lg:col-span-2 lg:row-start-4 lg:mt-3',
        )}
      >
        <span className="whitespace-nowrap font-[560]">
          {t.count} {plural(t.count, ['модель', 'модели', 'моделей'])}
        </span>
        {t.minPrice != null && <span className="whitespace-nowrap text-steel">от {formatPrice(t.minPrice)}</span>}
      </div>
      {t.cover?.img && (
        <div
          className={clsx(
            'relative col-start-2 row-start-3 -mb-1 -mr-1 mt-3 aspect-square w-full self-end justify-self-end overflow-hidden [container-type:size] md:-mb-2 md:-mr-2',
            size === 'xl' && 'max-w-[300px] sm:max-w-[340px] lg:aspect-auto lg:h-full lg:max-h-[430px] lg:min-h-[280px] lg:max-w-none',
            size === 'wide' && 'max-w-[190px] sm:max-w-[230px]',
            size === 'sm' && 'max-w-[170px] lg:col-span-2 lg:col-start-1 lg:max-w-[180px]',
          )}
        >
          <CoverImage cover={{ ...t.cover, img: t.cover.img }} size={size} />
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
