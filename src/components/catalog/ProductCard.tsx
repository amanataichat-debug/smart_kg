import Image from 'next/image'
import Link from 'next/link'
import type { Brand, Product } from '@/payload-types'
import { AddToCartIcon } from '../cart/AddToCart'
import { FORM_FACTOR_LABELS, type FormFactor } from '@/lib/delta/classify'
import { formatPrice } from '@/lib/format'
import { firstImage, imageSrc } from '@/lib/media'

export function productChips(p: Pick<Product, 'megapixels' | 'lens' | 'formFactor' | 'features'>) {
  const chips: string[] = []
  if (p.megapixels) chips.push(`${p.megapixels} Мп`)
  if (p.lens) chips.push(p.lens)
  if (p.formFactor && p.formFactor !== 'other') chips.push(FORM_FACTOR_LABELS[p.formFactor as FormFactor])
  if (p.features?.includes('color-night')) chips.push('Цветная ночью')
  return chips
}

export function ProductCard({ p, priority = false, onPanel = false }: { p: Product; priority?: boolean; onPanel?: boolean }) {
  const img = firstImage(p.images)
  const src = imageSrc(img, 'card')
  const brand = typeof p.brand === 'object' ? (p.brand as Brand | null) : null
  const href = `/catalog/${p.slug}`
  return (
    <article className="group relative flex flex-col">
      <div className={`relative aspect-square overflow-hidden rounded-[var(--radius-photo)] ${onPanel ? 'bg-housing' : 'bg-panel'}`}>
        {src ? (
          <Image
            src={src}
            alt={img?.alt || p.title}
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
        {brand && <span className="text-[13px] text-steel">{brand.name}</span>}
        <h3 className="mt-0.5 line-clamp-2 text-[15px] font-[520] leading-snug [font-variation-settings:'SHRP'_0] tracking-normal">
          <Link href={href} className="after:absolute after:inset-0 after:content-['']">
            {p.title}
          </Link>
        </h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {productChips(p).slice(0, 3).map((c) => (
            <span key={c} className={`chip ${onPanel ? 'bg-housing' : 'bg-panel'}`}>{c}</span>
          ))}
        </div>
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <div>
            {p.oldPrice && p.oldPrice > (p.price ?? 0) ? (
              <div className="price text-[13px] text-steel line-through">{formatPrice(p.oldPrice)}</div>
            ) : null}
            <div className="price text-[20px] font-[640]">{formatPrice(p.price)}</div>
          </div>
          <AddToCartIcon
            item={{ id: p.id, slug: p.slug ?? '', title: p.title, sku: p.sku, price: p.price ?? 0, image: src }}
          />
        </div>
      </div>
    </article>
  )
}
