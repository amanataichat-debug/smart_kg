import Image from 'next/image'
import Link from 'next/link'
import { AddToCartIcon } from '../cart/AddToCart'
import { itemChips, type CatalogItem } from '@/lib/catalog'
import { formatPrice } from '@/lib/format'

export function ProductCard({ p, priority = false, onPanel = false }: { p: CatalogItem; priority?: boolean; onPanel?: boolean }) {
  const href = `/catalog/${p.slug}`
  return (
    <article className="group relative flex flex-col">
      <div
        className={`relative aspect-square overflow-hidden rounded-[var(--radius-photo)] transition-transform duration-150 group-active:scale-[0.98] ${onPanel ? 'bg-housing' : 'bg-panel'}`}
      >
        {p.img ? (
          <Image
            src={p.img}
            alt={p.imgAlt || p.title}
            fill
            sizes="(min-width: 1200px) 300px, (min-width: 768px) 33vw, 50vw"
            className="object-contain p-[9%] transition-transform duration-500 ease-[var(--ease-out-quart)] group-hover:scale-[1.04]"
            priority={priority}
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-sm text-steel">Фото скоро</div>
        )}
        {!p.inStock && (
          <span className="absolute left-3 top-3 rounded-full bg-housing px-2.5 py-1 text-[12px] text-steel">Под заказ</span>
        )}
      </div>
      <div className="mt-3 flex flex-1 flex-col px-1">
        {p.brandName && <span className="text-[13px] text-steel">{p.brandName}</span>}
        <h3 className="mt-0.5 line-clamp-2 text-[15px] font-[520] leading-snug tracking-normal [font-variation-settings:'SHRP'_0]">
          <Link href={href} className="after:absolute after:inset-0 after:content-['']">
            {p.title}
          </Link>
        </h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {itemChips(p)
            .slice(0, 3)
            .map((c) => (
              <span key={c} className={`chip ${onPanel ? 'bg-housing' : 'bg-panel'}`}>
                {c}
              </span>
            ))}
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="min-w-0">
            {p.oldPrice ? <div className="price text-[13px] text-steel line-through">{formatPrice(p.oldPrice)}</div> : null}
            <div className="price whitespace-nowrap text-[17px] font-[640] min-[400px]:text-[19px] md:text-[20px]">{formatPrice(p.price)}</div>
          </div>
          <AddToCartIcon
            className="size-10 md:size-11"
            item={{ id: p.id, slug: p.slug, title: p.title, sku: p.sku, price: p.price, image: p.img }}
          />
        </div>
      </div>
    </article>
  )
}
