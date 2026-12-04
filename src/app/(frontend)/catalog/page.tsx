import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { CatalogApp, CatalogView } from '@/components/catalog/CatalogApp'
import { getCatalogItems, getCategories } from '@/lib/data'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Каталог камер видеонаблюдения',
  description: 'IP, Wi-Fi и аналоговые камеры Hikvision, Dahua, Imou, TP-Link с ценами и наличием. Заказ в WhatsApp, монтаж в Бишкеке.',
  alternates: { canonical: '/catalog' },
}

/** Static page: the product list ships with the HTML and is filtered in the browser. */
export default async function CatalogPage() {
  const [items, cats] = await Promise.all([getCatalogItems(), getCategories()])
  const categories = cats.map((c) => ({ slug: c.slug ?? '', title: c.title }))
  const brandMap = new Map<string, string>()
  for (const p of items) if (p.brand && !brandMap.has(p.brand)) brandMap.set(p.brand, p.brandName ?? p.brand)
  const brands = [...brandMap].map(([slug, name]) => ({ slug, name }))
  const props = { items, categories, brands }

  return (
    <div className="container-x pb-24 pt-8 md:pt-12">
      <nav aria-label="Хлебные крошки" className="text-[14px] text-steel">
        <Link href="/" className="hover:text-lens">
          Главная
        </Link>{' '}
        <span aria-hidden>/</span> Каталог
      </nav>
      {/* the fallback is the unfiltered catalog, so the page is complete before scripts load */}
      <Suspense fallback={<CatalogView {...props} search="" />}>
        <CatalogApp {...props} />
      </Suspense>
    </div>
  )
}
