'use client'
import clsx from 'clsx'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import { CAMERA_TYPE_LABELS, FEATURE_LABELS, FORM_FACTOR_LABELS } from '@/lib/delta/classify'
import { cameraWord } from '@/lib/format'

type Facets = {
  type: [string, number][]
  form: [string, number][]
  feat: [string, number][]
  mp: [number, number][]
  brands: { slug: string; name: string; count: number }[]
  priceRange: [number, number]
}

const MP_STEPS = [2, 4, 5, 8]
const TYPE_ORDER = ['ip', 'wifi', 'analog']
const FORM_ORDER = ['bullet', 'dome', 'turret', 'ptz', 'cube', 'fisheye', 'bulb']
const FEAT_ORDER = ['color-night', 'ai', 'mic', 'poe', 'outdoor', 'sd', 'speaker', 'solar', '4g']

function useQueryState() {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const [pending, start] = useTransition()

  const getList = (k: string) => (sp.get(k) ?? '').split(',').filter(Boolean)
  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString())
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k)
      else next.set(k, v)
    }
    next.delete('page')
    start(() => router.push(`${pathname}${next.size ? `?${next}` : ''}`, { scroll: false }))
  }
  const toggle = (k: string, v: string) => {
    const cur = getList(k)
    const nextList = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]
    update({ [k]: nextList.join(',') || null })
  }
  return { sp, getList, update, toggle, pending }
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-line py-5 first:border-t-0 first:pt-0">
      <legend className="float-left mb-3 w-full text-[15px] font-[600]">{title}</legend>
      <div className="clear-both flex flex-wrap gap-2">{children}</div>
    </fieldset>
  )
}

function Toggle({ on, count, onClick, children }: { on: boolean; count?: number; onClick: () => void; children: React.ReactNode }) {
  const disabled = !on && count === 0
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={clsx(
        'inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-[14px] transition-colors',
        on ? 'bg-lens text-housing' : 'bg-panel text-lens hover:shadow-[inset_0_0_0_1.5px_var(--color-lens)]',
        disabled && 'cursor-not-allowed opacity-40 hover:shadow-none',
      )}
    >
      {children}
      {count !== undefined && <span className={clsx('tabular-nums', on ? 'text-housing/60' : 'text-steel')}>{count}</span>}
    </button>
  )
}

function PriceForm({
  initialMin,
  initialMax,
  range,
  onApply,
}: {
  initialMin: string
  initialMax: string
  range: [number, number]
  onApply: (min: string, max: string) => void
}) {
  const [min, setMin] = useState(initialMin)
  const [max, setMax] = useState(initialMax)
  return (
    <form
      className="flex w-full items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        onApply(min, max)
      }}
    >
      <label className="sr-only" htmlFor="pmin">Цена от</label>
      <input id="pmin" inputMode="numeric" className="field min-h-10 py-2" placeholder={`от ${range[0]}`} value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} />
      <span className="text-steel">—</span>
      <label className="sr-only" htmlFor="pmax">Цена до</label>
      <input id="pmax" inputMode="numeric" className="field min-h-10 py-2" placeholder={`до ${range[1]}`} value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))} />
      <button type="submit" className="btn btn-primary btn-sm px-4">ОК</button>
    </form>
  )
}

function FilterBody({ facets }: { facets: Facets }) {
  const { getList, toggle, update, sp } = useQueryState()
  const fm = (entries: [string | number, number][]) => new Map(entries.map(([k, v]) => [String(k), v]))
  const type = fm(facets.type)
  const form = fm(facets.form)
  const feat = fm(facets.feat)
  const mpCounts = facets.mp
  const mp = Number(sp.get('mp') ?? 0)

  return (
    <div>
      <Group title="Тип камеры">
        {TYPE_ORDER.filter((k) => type.has(k) || getList('type').includes(k)).map((k) => (
          <Toggle key={k} on={getList('type').includes(k)} count={type.get(k) ?? 0} onClick={() => toggle('type', k)}>
            {CAMERA_TYPE_LABELS[k as keyof typeof CAMERA_TYPE_LABELS].replace(' (TurboHD / HDCVI)', '')}
          </Toggle>
        ))}
      </Group>
      <Group title="Корпус">
        {FORM_ORDER.filter((k) => form.has(k) || getList('form').includes(k)).map((k) => (
          <Toggle key={k} on={getList('form').includes(k)} count={form.get(k) ?? 0} onClick={() => toggle('form', k)}>
            {FORM_FACTOR_LABELS[k as keyof typeof FORM_FACTOR_LABELS]}
          </Toggle>
        ))}
      </Group>
      <Group title="Разрешение">
        {MP_STEPS.map((v) => {
          const n = mpCounts.filter(([m]) => m >= v).reduce((s, [, c]) => s + c, 0)
          return (
            <Toggle key={v} on={mp === v} count={n} onClick={() => update({ mp: mp === v ? null : String(v) })}>
              от {v} Мп
            </Toggle>
          )
        })}
      </Group>
      <Group title="Возможности">
        {FEAT_ORDER.filter((k) => feat.has(k) || getList('feat').includes(k)).map((k) => (
          <Toggle key={k} on={getList('feat').includes(k)} count={feat.get(k) ?? 0} onClick={() => toggle('feat', k)}>
            {FEATURE_LABELS[k as keyof typeof FEATURE_LABELS]}
          </Toggle>
        ))}
      </Group>
      <Group title="Бренд">
        {facets.brands.map((b) => (
          <Toggle key={b.slug} on={getList('brand').includes(b.slug)} count={b.count} onClick={() => toggle('brand', b.slug)}>
            {b.name}
          </Toggle>
        ))}
      </Group>
      <Group title="Цена, сом">
        {/* keyed by the URL values so the inputs reset when filters change elsewhere (reset, back button) */}
        <PriceForm
          key={`${sp.get('min') ?? ''}-${sp.get('max') ?? ''}`}
          initialMin={sp.get('min') ?? ''}
          initialMax={sp.get('max') ?? ''}
          range={facets.priceRange}
          onApply={(min, max) => update({ min: min || null, max: max || null })}
        />
      </Group>
      <Group title="Наличие">
        <Toggle on={sp.get('stock') === '1'} onClick={() => update({ stock: sp.get('stock') === '1' ? null : '1' })}>
          Только в наличии
        </Toggle>
      </Group>
    </div>
  )
}

export function CatalogToolbar({ total, facets }: { total: number; facets: Facets }) {
  const { sp, update, pending } = useQueryState()
  const [q, setQ] = useState(sp.get('q') ?? '')
  // follow the URL when it changes from outside (back/forward), but not when it only echoes what was typed
  const urlQ = sp.get('q') ?? ''
  const [seenQ, setSeenQ] = useState(urlQ)
  const [sentQ, setSentQ] = useState<string | null>(null)
  if (urlQ !== seenQ) {
    setSeenQ(urlQ)
    if (urlQ === sentQ) setSentQ(null)
    else setQ(urlQ)
  }
  const [sheet, setSheet] = useState(false)
  const activeCount = ['type', 'form', 'feat', 'brand'].reduce((s, k) => s + (sp.get(k)?.split(',').filter(Boolean).length ?? 0), 0) + (sp.get('mp') ? 1 : 0) + (sp.get('min') || sp.get('max') ? 1 : 0) + (sp.get('stock') ? 1 : 0)

  useEffect(() => {
    const id = setTimeout(() => {
      const next = q.trim()
      if (urlQ === next) return
      setSentQ(next)
      update({ q: next || null })
    }, 350)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])
  useEffect(() => {
    document.documentElement.style.overflow = sheet ? 'hidden' : ''
  }, [sheet])

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Поиск по названию или артикулу</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-steel" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Модель, бренд или артикул"
            className="field pl-12"
          />
        </label>
        <div className="flex gap-3">
          <button type="button" onClick={() => setSheet(true)} className="btn btn-ghost flex-1 lg:hidden">
            <SlidersHorizontal className="size-5" /> Фильтры{activeCount ? ` (${activeCount})` : ''}
          </button>
          <label className="relative flex-1 sm:flex-none">
            <span className="sr-only">Сортировка</span>
            <select
              value={sp.get('sort') ?? 'price'}
              onChange={(e) => update({ sort: e.target.value === 'price' ? null : e.target.value })}
              className="field min-w-[200px] appearance-none pr-10"
            >
              <option value="price">Сначала дешевле</option>
              <option value="-price">Сначала дороже</option>
              <option value="mp">По разрешению</option>
              <option value="new">Новинки</option>
            </select>
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-steel" aria-hidden>▾</span>
          </label>
        </div>
      </div>
      <p className={clsx('mt-4 text-[15px] text-steel transition-opacity', pending && 'opacity-50')} aria-live="polite">
        {pending ? 'Ищем…' : `Найдено: ${cameraWord(total)}`}
        {activeCount > 0 && (
          <button
            type="button"
            className="ml-3 font-[560] text-lens underline decoration-line decoration-2 underline-offset-4"
            onClick={() => update({ type: null, form: null, feat: null, brand: null, mp: null, min: null, max: null, stock: null, category: null })}
          >
            Сбросить фильтры
          </button>
        )}
      </p>

      {/* mobile sheet */}
      <div className={clsx('fixed inset-0 z-50 lg:hidden', sheet ? 'visible' : 'invisible')} aria-hidden={!sheet}>
        <div className={clsx('absolute inset-0 bg-lens/40 transition-opacity', sheet ? 'opacity-100' : 'opacity-0')} onClick={() => setSheet(false)} />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Фильтры"
          data-lenis-prevent
          className={clsx(
            'absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto rounded-t-[24px] bg-housing px-5 pb-28 pt-5 transition-transform duration-300 ease-[var(--ease-out-quart)]',
            sheet ? 'translate-y-0' : 'translate-y-full',
          )}
        >
          <div className="mb-5 flex items-center justify-between">
            <h2 className="display text-[26px] font-[640]">Фильтры</h2>
            <button type="button" onClick={() => setSheet(false)} className="grid size-11 place-items-center rounded-full bg-panel" aria-label="Закрыть фильтры">
              <X className="size-5" />
            </button>
          </div>
          <FilterBody facets={facets} />
          <div className="fixed inset-x-0 bottom-0 border-t border-line bg-housing p-4">
            <button type="button" onClick={() => setSheet(false)} className="btn btn-primary w-full">
              Показать {cameraWord(total)}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

export function CatalogSidebar({ facets }: { facets: Facets }) {
  return (
    <aside className="hidden lg:block" aria-label="Фильтры">
      <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pb-8 pr-2" data-lenis-prevent>
        <FilterBody facets={facets} />
      </div>
    </aside>
  )
}
