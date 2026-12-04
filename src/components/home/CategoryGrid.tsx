import clsx from 'clsx'
import Image from 'next/image'
import Link from 'next/link'
import type { Product } from '@/payload-types'
import { formatPrice, plural } from '@/lib/format'
import { firstImage, imageSrc } from '@/lib/media'

type Tile = {
  href: string
  title: string
  tagline?: string | null
  count: number
  minPrice: number | null
  cover: Product | null
}

function TileCard({ t, size }: { t: Tile; size: 'xl' | 'wide' | 'sm' }) {
  const img = firstImage(t.cover?.images)
  const src = imageSrc(img, size === 'xl' ? 'large' : 'card')
  return (
    <Link
      href={t.href}
      className={clsx(
        'group relative flex overflow-hidden rounded-[var(--radius-photo)] bg-panel p-6 transition-shadow duration-300 hover:shadow-[0_20px_50px_-30px_rgba(13,27,42,.5)] md:p-8',
        size === 'xl' && 'min-h-[360px] flex-col sm:col-span-2 lg:row-span-2 lg:min-h-[560px]',
        size === 'wide' && 'min-h-[240px] flex-col sm:col-span-2',
        size === 'sm' && 'min-h-[240px] flex-col',
      )}
    >
      <div className="relative z-10">
        <h3 className={clsx('display font-[640]', size === 'xl' ? 'text-[34px] md:text-[48px]' : 'text-[26px] md:text-[30px]')}>
          {t.title}
        </h3>
        {t.tagline && <p className="mt-2 max-w-[24ch] text-[15px] text-steel">{t.tagline}</p>}
      </div>
      <div className="relative z-10 mt-auto pt-6 text-[15px]">
        <span className="font-[560]">
          {t.count} {plural(t.count, ['модель', 'модели', 'моделей'])}
        </span>
        {t.minPrice != null && <span className="text-steel"> от {formatPrice(t.minPrice)}</span>}
      </div>
      {src && (
        <Image
          src={src}
          alt=""
          width={size === 'xl' ? 640 : 320}
          height={size === 'xl' ? 640 : 320}
          sizes={size === 'xl' ? '(min-width: 1024px) 40vw, 80vw' : '(min-width: 1024px) 20vw, 50vw'}
          className={clsx(
            'pointer-events-none absolute object-contain transition-transform duration-700 ease-[var(--ease-out-quart)] group-hover:-translate-y-1 group-hover:scale-[1.03]',
            size === 'xl' && 'bottom-[-4%] right-[-6%] w-[78%] max-w-[560px]',
            size === 'wide' && 'bottom-[-10%] right-[2%] w-[44%] max-w-[300px]',
            size === 'sm' && 'bottom-[-6%] right-[-8%] w-[62%]',
          )}
        />
      )}
    </Link>
  )
}

export function CategoryGrid({ tiles }: { tiles: Tile[] }) {
  const [first, second, ...rest] = tiles
  return (
    <section className="container-x py-20 md:py-28" aria-labelledby="cat-title">
      <div className="flex items-end justify-between gap-6">
        <h2 id="cat-title" className="display text-[36px] font-[640] md:text-[56px]">Каталог камер</h2>
        <Link href="/catalog" className="hidden text-[16px] font-[560] underline decoration-line decoration-2 underline-offset-[6px] hover:decoration-lens sm:block">
          Весь каталог
        </Link>
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2 md:mt-14">
        {first && <TileCard t={first} size="xl" />}
        {second && <TileCard t={second} size="wide" />}
        {rest.map((t) => (
          <TileCard key={t.href} t={t} size="sm" />
        ))}
      </div>
    </section>
  )
}
