import Link from 'next/link'
import { ProductCard } from '@/components/catalog/ProductCard'
import { CategoryGrid } from '@/components/home/CategoryGrid'
import { AlarmDemo } from '@/components/home/AlarmDemo'
import { ContactBlock } from '@/components/home/ContactBlock'
import { Hero } from '@/components/home/Hero'
import { InstallSteps } from '@/components/home/InstallSteps'
import { LensPlanner } from '@/components/home/LensPlanner'
import { Scenarios } from '@/components/home/Scenarios'
import { lensGroup } from '@/lib/catalog'
import {
  SCENARIOS,
  getCatalogItems,
  getCategoryStats,
  getFeatured,
  getPtzStats,
  getScenarioProducts,
  getSettings,
} from '@/lib/data'

export const revalidate = 300

export default async function HomePage() {
  const [s, all, catStats, ptz, featured, scenarioProducts] = await Promise.all([
    getSettings(),
    getCatalogItems(),
    getCategoryStats(),
    getPtzStats(),
    getFeatured(8),
    getScenarioProducts(),
  ])

  const brandCounts = new Map<string, { name: string; slug: string; n: number }>()
  for (const p of all) {
    if (!p.brand) continue
    const cur = brandCounts.get(p.brand) ?? { name: p.brandName ?? p.brand, slug: p.brand, n: 0 }
    cur.n++
    brandCounts.set(p.brand, cur)
  }
  const lensCounts: Record<string, number> = {}
  for (const p of all) {
    const g = lensGroup(p.lens)
    if (g) lensCounts[g] = (lensCounts[g] ?? 0) + 1
  }
  const brands = [...brandCounts.values()].sort((a, b) => b.n - a.n).map(({ name, slug }) => ({ name, slug }))

  const tiles = [
    ...catStats
      .filter((c) => c.count > 0)
      .map((c) => ({
        href: `/catalog?category=${c.category.slug}`,
        title: c.category.title,
        tagline: c.category.tagline,
        count: c.count,
        minPrice: c.minPrice,
        cover: c.cover,
      })),
    ...(ptz.count
      ? [
          {
            href: '/catalog?form=ptz',
            title: 'Поворотные PTZ',
            tagline: 'Одна камера вместо трёх: поворот на 360° и зум',
            count: ptz.count,
            minPrice: ptz.minPrice,
            cover: ptz.cover,
          },
        ]
      : []),
  ]

  const scenarios = SCENARIOS.map((sc) => {
    const data = scenarioProducts.find((x) => x.key === sc.key)
    return { key: sc.key, title: sc.title, text: sc.text, href: sc.href, hint: sc.hint, total: data?.total ?? 0, items: data?.items ?? [] }
  }).filter((x) => x.items.length)

  return (
    <>
      <Hero
        title={s.heroTitle || 'Камеры видеонаблюдения в Бишкеке'}
        text={s.heroText || ''}
        whatsapp={s.whatsapp}
        stats={s.stats ?? []}
        brands={brands}
        productCount={all.length}
      />
      {tiles.length > 0 && <CategoryGrid tiles={tiles} />}
      <LensPlanner counts={lensCounts} />
      {scenarios.length > 0 && <Scenarios scenarios={scenarios} />}
      <AlarmDemo whatsapp={s.whatsapp} />
      {featured.length > 0 && (
        <section className="container-x py-20 md:py-28" aria-labelledby="popular-title">
          <div className="flex items-end justify-between gap-6">
            <h2 id="popular-title" className="display text-[36px] font-[640] md:text-[56px]">Популярные модели</h2>
            <Link href="/catalog" className="hidden text-[16px] font-[560] underline decoration-line decoration-2 underline-offset-[6px] hover:decoration-lens sm:block">
              Весь каталог
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:mt-14 md:grid-cols-3 lg:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}
      <InstallSteps whatsapp={s.whatsapp} />
      <ContactBlock s={s} />
    </>
  )
}
