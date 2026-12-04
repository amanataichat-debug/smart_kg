'use client'
import clsx from 'clsx'
import Link from 'next/link'
import { useState } from 'react'
import type { CatalogItem } from '@/lib/catalog'
import { ProductCard } from '../catalog/ProductCard'

type Scenario = { key: string; title: string; text: string; href: string; hint: string; total: number; items: CatalogItem[] }

export function Scenarios({ scenarios }: { scenarios: Scenario[] }) {
  const [active, setActive] = useState(scenarios[1]?.key ?? scenarios[0]?.key)
  const s = scenarios.find((x) => x.key === active) ?? scenarios[0]
  if (!s) return null
  return (
    <section className="bg-panel py-20 md:py-28" aria-labelledby="pick-title">
      <div className="container-x grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div>
          <h2 id="pick-title" className="display text-[36px] font-[640] md:text-[56px]">Какие камеры нужны вам</h2>
          <p className="mt-4 max-w-[42ch] text-[17px] text-steel">
            Выберите объект: покажем подходящие модели в трёх ценовых уровнях.
          </p>
          <div role="tablist" aria-label="Объект" className="mt-8 flex flex-wrap gap-2 lg:flex-col lg:items-start">
            {scenarios.map((x) => (
              <button
                key={x.key}
                role="tab"
                type="button"
                id={`tab-${x.key}`}
                aria-selected={x.key === s.key}
                aria-controls="pick-panel"
                onClick={() => setActive(x.key)}
                className={clsx(
                  'rounded-full px-5 py-3 text-[16px] font-[560] transition-colors lg:px-0 lg:py-1 lg:text-[30px] lg:font-[620] lg:[font-variation-settings:"SHRP"_100]',
                  x.key === s.key
                    ? 'bg-lens text-housing lg:bg-transparent lg:text-lens'
                    : 'bg-housing text-steel hover:text-lens lg:bg-transparent lg:text-lens/35',
                )}
              >
                {x.title}
              </button>
            ))}
          </div>
        </div>
        <div id="pick-panel" role="tabpanel" aria-labelledby={`tab-${s.key}`} key={s.key} className="motion-safe:animate-[rise_.45s_var(--ease-out-quart)_both]">
          <p className="max-w-[56ch] text-[18px] leading-relaxed">{s.text}</p>
          <p className="mt-2 text-[15px] text-steel">Что смотреть в характеристиках: {s.hint}</p>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3">
            {s.items.map((p, i) => (
              <div key={p.id} className={clsx(i === 2 && 'hidden md:block')}>
                <ProductCard p={p} onPanel />
              </div>
            ))}
          </div>
          <Link href={s.href} className="btn btn-ghost mt-8">
            Все подходящие: {s.total}
          </Link>
        </div>
      </div>
    </section>
  )
}
