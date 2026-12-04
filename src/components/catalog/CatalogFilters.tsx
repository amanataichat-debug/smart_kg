'use client'
import clsx from 'clsx'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { LENS_OPTIONS, type CatalogQuery, type Facets } from '@/lib/catalog'
import { CAMERA_TYPE_LABELS, FEATURE_LABELS, FORM_FACTOR_LABELS } from '@/lib/delta/classify'
import { cameraWord } from '@/lib/format'

export type SetParams = (patch: Record<string, string | null>, opts?: { replace?: boolean; keepPage?: boolean }) => void

const MP_STEPS = [2, 4, 5, 8]
const TYPE_ORDER = ['ip', 'wifi', 'analog'] as const
const FORM_ORDER = ['bullet', 'dome', 'turret', 'ptz', 'cube', 'fisheye', 'bulb'] as const
const FEAT_ORDER = ['color-night', 'ai', 'mic', 'poe', 'outdoor', 'sd', 'speaker', 'solar', '4g'] as const

export const activeFilterCount = (q: CatalogQuery) =>
  q.type.length + q.form.length + q.feat.length + q.brand.length + q.lens.length + (q.mp ? 1 : 0) + (q.min || q.max ? 1 : 0) + (q.stock ? 1 : 0) + (q.category ? 1 : 0)

const toggleIn = (list: string[], v: string) => {
  const next = list.includes(v) ? list.filter((x) => x !== v) : [...list, v]
  return next.join(',') || null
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
        'inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-[14px] transition-[background-color,color,transform] duration-150 active:scale-95',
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
      <input id="pmin" inputMode="numeric" className="field min-h-10 min-w-0 py-2" placeholder={`от ${range[0]}`} value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} />
      <span className="text-steel">—</span>
      <label className="sr-only" htmlFor="pmax">Цена до</label>
      <input id="pmax" inputMode="numeric" className="field min-h-10 min-w-0 py-2" placeholder={`до ${range[1]}`} value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))} />
      <button type="submit" className="btn btn-primary btn-sm shrink-0 px-4">ОК</button>
    </form>
  )
}

type Props = { facets: Facets; q: CatalogQuery; setParams: SetParams }

function FilterBody({ facets, q, setParams }: Props) {
  const typeKeys = TYPE_ORDER.filter((k) => facets.type[k] !== undefined || q.type.includes(k))
  const formKeys = FORM_ORDER.filter((k) => facets.form[k] !== undefined || q.form.includes(k))
  const featKeys = FEAT_ORDER.filter((k) => facets.feat[k] !== undefined || q.feat.includes(k))
  const lensKeys = LENS_OPTIONS.filter((o) => facets.lens[o.value] !== undefined || q.lens.includes(o.value))
  return (
    <div>
      <Group title="Тип камеры">
        {typeKeys.map((k) => (
          <Toggle key={k} on={q.type.includes(k)} count={facets.type[k] ?? 0} onClick={() => setParams({ type: toggleIn(q.type, k) })}>
            {CAMERA_TYPE_LABELS[k].replace(' (TurboHD / HDCVI)', '')}
          </Toggle>
        ))}
      </Group>
      <Group title="Корпус">
        {formKeys.map((k) => (
          <Toggle key={k} on={q.form.includes(k)} count={facets.form[k] ?? 0} onClick={() => setParams({ form: toggleIn(q.form, k) })}>
            {FORM_FACTOR_LABELS[k]}
          </Toggle>
        ))}
      </Group>
      <Group title="Разрешение">
        {MP_STEPS.map((v) => {
          const n = facets.mp.filter(([m]) => m >= v).reduce((s, [, c]) => s + c, 0)
          return (
            <Toggle key={v} on={q.mp === v} count={n} onClick={() => setParams({ mp: q.mp === v ? null : String(v) })}>
              от {v} Мп
            </Toggle>
          )
        })}
      </Group>
      {lensKeys.length > 0 && (
        <Group title="Объектив">
          {lensKeys.map((o) => (
            <Toggle key={o.value} on={q.lens.includes(o.value)} count={facets.lens[o.value] ?? 0} onClick={() => setParams({ lens: toggleIn(q.lens, o.value) })}>
              {o.label}
            </Toggle>
          ))}
        </Group>
      )}
      <Group title="Возможности">
        {featKeys.map((k) => (
          <Toggle key={k} on={q.feat.includes(k)} count={facets.feat[k] ?? 0} onClick={() => setParams({ feat: toggleIn(q.feat, k) })}>
            {FEATURE_LABELS[k]}
          </Toggle>
        ))}
      </Group>
      <Group title="Бренд">
        {facets.brands.map((b) => (
          <Toggle key={b.slug} on={q.brand.includes(b.slug)} count={b.count} onClick={() => setParams({ brand: toggleIn(q.brand, b.slug) })}>
            {b.name}
          </Toggle>
        ))}
      </Group>
      <Group title="Цена, сом">
        {/* keyed by the URL values so the inputs reset when filters change elsewhere (reset, back button) */}
        <PriceForm
          key={`${q.min ?? ''}-${q.max ?? ''}`}
          initialMin={q.min ? String(q.min) : ''}
          initialMax={q.max ? String(q.max) : ''}
          range={facets.priceRange}
          onApply={(min, max) => setParams({ min: min || null, max: max || null })}
        />
      </Group>
      <Group title="Наличие">
        <Toggle on={q.stock} onClick={() => setParams({ stock: q.stock ? null : '1' })}>
          Только в наличии
        </Toggle>
      </Group>
    </div>
  )
}

const RESET = { type: null, form: null, feat: null, brand: null, lens: null, mp: null, min: null, max: null, stock: null, category: null }

export function CatalogToolbar({ total, facets, q, setParams }: Props & { total: number }) {
  const urlQ = q.q ?? ''
  const [text, setText] = useState(urlQ)
  // follow the URL when it changes from outside (back/forward, reset), but not when it only echoes what was typed
  const [seenQ, setSeenQ] = useState(urlQ)
  const [sentQ, setSentQ] = useState<string | null>(null)
  if (urlQ !== seenQ) {
    setSeenQ(urlQ)
    if (urlQ === sentQ) setSentQ(null)
    else setText(urlQ)
  }
  const [sheet, setSheet] = useState(false)
  const active = activeFilterCount(q)

  useEffect(() => {
    const id = setTimeout(() => {
      const next = text.trim()
      if (urlQ === next) return
      setSentQ(next)
      setParams({ q: next || null }, { replace: true })
    }, 180)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])
  useEffect(() => {
    document.documentElement.style.overflow = sheet ? 'hidden' : ''
    if (!sheet) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSheet(false)
    window.addEventListener('keydown', onKey)
    return () => {
      document.documentElement.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [sheet])

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Поиск по названию или артикулу</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-steel" aria-hidden />
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Модель, бренд или артикул"
            enterKeyHint="search"
            className="field pl-12"
          />
        </label>
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <button type="button" onClick={() => setSheet(true)} className="btn btn-ghost min-w-0 px-4 lg:hidden">
            <SlidersHorizontal className="size-5 shrink-0" />
            <span className="truncate">Фильтры{active ? ` · ${active}` : ''}</span>
          </button>
          <label className="relative min-w-0 lg:col-span-2">
            <span className="sr-only">Сортировка</span>
            <select
              value={q.sort}
              onChange={(e) => setParams({ sort: e.target.value === 'price' ? null : e.target.value })}
              className="field appearance-none truncate pr-9 sm:w-[210px]"
            >
              <option value="price">Сначала дешевле</option>
              <option value="-price">Сначала дороже</option>
              <option value="mp">По разрешению</option>
              <option value="new">Новинки</option>
            </select>
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-steel" aria-hidden>▾</span>
          </label>
        </div>
      </div>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-3 text-[15px] text-steel" aria-live="polite">
        <span>Найдено: {cameraWord(total)}</span>
        {active > 0 && (
          <button type="button" className="font-[560] text-lens underline decoration-line decoration-2 underline-offset-4" onClick={() => setParams(RESET)}>
            Сбросить фильтры
          </button>
        )}
      </p>

      {/* mobile sheet */}
      <div className={clsx('fixed inset-0 z-50 lg:hidden', sheet ? 'visible' : 'invisible')} aria-hidden={!sheet}>
        <div className={clsx('absolute inset-0 bg-lens/40 transition-opacity duration-200', sheet ? 'opacity-100' : 'opacity-0')} onClick={() => setSheet(false)} />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Фильтры"
          data-lenis-prevent
          className={clsx(
            'absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-[24px] bg-housing transition-transform duration-300 ease-[var(--ease-out-quart)]',
            sheet ? 'translate-y-0' : 'translate-y-full',
          )}
        >
          <div className="flex items-center justify-between px-5 pb-3 pt-5">
            <h2 className="display text-[26px] font-[640]">Фильтры</h2>
            <button type="button" onClick={() => setSheet(false)} className="grid size-11 place-items-center rounded-full bg-panel" aria-label="Закрыть фильтры">
              <X className="size-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
            <FilterBody facets={facets} q={q} setParams={setParams} />
          </div>
          <div className="flex gap-3 border-t border-line bg-housing p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
            {active > 0 && (
              <button type="button" onClick={() => setParams(RESET)} className="btn btn-ghost px-5">
                Сбросить
              </button>
            )}
            <button type="button" onClick={() => setSheet(false)} className="btn btn-primary flex-1">
              Показать {cameraWord(total)}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

export function CatalogSidebar(props: Props) {
  return (
    <aside className="hidden lg:block" aria-label="Фильтры">
      <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto overscroll-contain pb-8 pr-2" data-lenis-prevent>
        <FilterBody {...props} />
      </div>
    </aside>
  )
}
