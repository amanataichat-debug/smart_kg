'use client'
import clsx from 'clsx'
import { Moon, Sun } from 'lucide-react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { WhatsAppIcon } from '../icons'
import { SceneBoundary } from './SceneBoundary'
import { whatsappUrl } from '@/lib/whatsapp'

const CameraScene = dynamic(() => import('./CameraScene'), { ssr: false })

type NetInfo = { saveData?: boolean; effectiveType?: string }

/**
 * The 3D camera (about 260 KB) loads only after the page itself has loaded and the browser is idle,
 * and not at all when the visitor saves data or is on a 2G connection. Until then a light drawing stands in.
 */
function useDeferred3D() {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    const net = (navigator as Navigator & { connection?: NetInfo }).connection
    if (net?.saveData || /2g/.test(net?.effectiveType ?? '')) return
    const hasIdle = typeof window.requestIdleCallback === 'function'
    let idle = 0
    let timer = 0
    const go = () => {
      if (hasIdle) idle = window.requestIdleCallback(() => setOk(true), { timeout: 1500 })
      else timer = window.setTimeout(() => setOk(true), 200)
    }
    if (document.readyState === 'complete') go()
    else window.addEventListener('load', go, { once: true })
    return () => {
      window.removeEventListener('load', go)
      if (hasIdle && idle) window.cancelIdleCallback(idle)
      clearTimeout(timer)
    }
  }, [])
  return ok
}

/** Flat drawing of the same bullet camera: shown instantly, replaced by the 3D model when it is ready. */
function CameraPoster({ night }: { night: boolean }) {
  const leds = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2
    return [278 + Math.cos(a) * 33, 226 + Math.sin(a) * 37]
  })
  return (
    <svg viewBox="0 0 400 360" className="absolute inset-0 m-auto h-full max-h-[420px] w-auto" aria-hidden>
      <defs>
        <linearGradient id="cp-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".55" stopColor="#e9edf1" />
          <stop offset="1" stopColor="#c9d1da" />
        </linearGradient>
        <radialGradient id="cp-lens" cx=".4" cy=".35" r=".7">
          <stop offset="0" stopColor="#3b4f68" />
          <stop offset=".6" stopColor="#0d1424" />
          <stop offset="1" stopColor="#04070c" />
        </radialGradient>
        <radialGradient id="cp-ir" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#ff3b44" stopOpacity=".55" />
          <stop offset="1" stopColor="#ff3b44" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="182" y="0" width="36" height="128" rx="14" fill="url(#cp-body)" />
      <circle cx="200" cy="138" r="30" fill="url(#cp-body)" />
      <g transform="rotate(-14 230 226)">
        <rect x="96" y="168" width="200" height="116" rx="42" fill="url(#cp-body)" />
        <rect x="110" y="160" width="196" height="30" rx="14" fill="#f6f8fa" />
      </g>
      <ellipse cx="278" cy="226" rx="54" ry="60" fill="#0b1018" />
      {night && <circle cx="278" cy="226" r="120" fill="url(#cp-ir)" />}
      {leds.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.2" fill={night ? '#ff4d55' : '#5a1a1f'} />
      ))}
      <circle cx="278" cy="226" r="22" fill="url(#cp-lens)" />
      <circle cx="271" cy="218" r="5" fill="#9fb4ff" opacity=".35" />
    </svg>
  )
}

const DAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
const pad = (n: number) => String(n).padStart(2, '0')
const osdTime = (d: Date) =>
  `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()} ${DAYS[d.getDay()]} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`

const subscribeSeconds = (cb: () => void) => {
  const id = setInterval(cb, 1000)
  return () => clearInterval(id)
}
const currentSecond = () => Math.floor(Date.now() / 1000)

function OsdClock() {
  // 0 on the server and during hydration, then the visitor's local time ticking every second
  const sec = useSyncExternalStore(subscribeSeconds, currentSecond, () => 0)
  return <span>{sec ? osdTime(new Date(sec * 1000)) : ' '}</span>
}

/** Detection frame that follows the visitor's cursor, like on-camera analytics. */
function DetectionBox({ area }: { area: React.RefObject<HTMLElement | null> }) {
  const box = useRef<HTMLDivElement>(null)
  const [score, setScore] = useState(97)
  useEffect(() => {
    const el = area.current
    const b = box.current
    if (!el || !b) return
    if (
      !window.matchMedia('(pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    let tx = 0,
      ty = 0,
      x = 0,
      y = 0,
      raf = 0,
      inside = false
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      tx = e.clientX - r.left
      ty = e.clientY - r.top
      if (!inside) {
        x = tx
        y = ty
      }
      inside = true
      b.style.opacity = '1'
    }
    const onLeave = () => {
      inside = false
      b.style.opacity = '0'
    }
    const loop = () => {
      x += (tx - x) * 0.14
      y += (ty - y) * 0.14
      b.style.transform = `translate3d(${x - 56}px, ${y - 70}px, 0)`
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    const id = setInterval(() => setScore(93 + Math.floor(Math.random() * 7)), 1400)
    return () => {
      cancelAnimationFrame(raf)
      clearInterval(id)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [area])

  return (
    <div
      ref={box}
      className="pointer-events-none absolute left-0 top-0 z-20 h-[140px] w-[112px] opacity-0 transition-opacity duration-300"
      aria-hidden
    >
      <div className="osd absolute -top-6 left-0 whitespace-nowrap bg-rec px-1.5 py-0.5 text-[11px] text-white">
        Человек {score}%
      </div>
      <div className="absolute inset-0 border-[1.5px] border-rec" />
    </div>
  )
}

function Corner({ pos, night }: { pos: 'tl' | 'tr' | 'bl' | 'br'; night: boolean }) {
  const map = {
    tl: 'left-0 top-0 border-l-[1.5px] border-t-[1.5px] origin-top-left',
    tr: 'right-0 top-0 border-r-[1.5px] border-t-[1.5px] origin-top-right',
    bl: 'left-0 bottom-0 border-l-[1.5px] border-b-[1.5px] origin-bottom-left',
    br: 'right-0 bottom-0 border-r-[1.5px] border-b-[1.5px] origin-bottom-right',
  }
  return (
    <span
      className={clsx(
        'absolute size-6 transition-colors duration-700 motion-safe:animate-[corner_.6s_var(--ease-out-quart)_both] md:size-9',
        night ? 'border-white/60' : 'border-lens/70',
        map[pos],
      )}
    />
  )
}

/** Day / IR-night switch, like the mode button in a camera app. */
function DayNight({ night, onChange }: { night: boolean; onChange: (night: boolean) => void }) {
  const modes = [
    { v: false, label: 'День', Icon: Sun },
    { v: true, label: 'Ночь, ИК', Icon: Moon },
  ]
  return (
    <div
      role="group"
      aria-label="Режим камеры"
      className={clsx(
        'inline-flex rounded-full p-1 text-[13px] font-[560] shadow-[0_8px_24px_-12px_rgba(13,27,42,.35)] backdrop-blur transition-colors duration-700',
        night ? 'bg-white/10 text-white' : 'bg-panel/90 text-lens',
      )}
    >
      {modes.map(({ v, label, Icon }) => (
        <button
          key={label}
          type="button"
          aria-pressed={night === v}
          onClick={() => onChange(v)}
          className={clsx(
            'flex h-9 items-center gap-1.5 rounded-full px-3.5 transition-[background-color,color,opacity,transform] duration-300 active:scale-95',
            night === v ? (v ? 'bg-rec text-white' : 'bg-lens text-housing') : 'opacity-70 hover:opacity-100',
          )}
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  )
}

const isNightHour = () => {
  const h = new Date().getHours()
  return h >= 20 || h < 6
}

type Props = {
  title: string
  text: string
  whatsapp?: string | null
  stats: { value?: string | null; label?: string | null }[]
  brands: { name: string; slug: string }[]
  productCount: number
}

export function Hero({ title, text, whatsapp, stats, brands, productCount }: Props) {
  const area = useRef<HTMLElement>(null)
  const [night, setNight] = useState(false)
  const show3d = useDeferred3D()
  const [ready3d, setReady3d] = useState(false)
  const touched = useRef(false)
  const choose = (v: boolean) => {
    touched.current = true
    setNight(v)
  }
  // after dark the camera switches itself to infrared, like a real one; the visitor can switch back
  useEffect(() => {
    if (!isNightHour()) return
    const id = setTimeout(() => {
      if (!touched.current) setNight(true)
    }, 1600)
    return () => clearTimeout(id)
  }, [])
  // the header above the hero follows the night look while the page is at the top
  useEffect(() => {
    const html = document.documentElement
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    const day = meta?.content
    if (night) html.dataset.heroNight = '1'
    else delete html.dataset.heroNight
    if (meta && night) meta.content = '#0A1420'
    return () => {
      delete html.dataset.heroNight
      if (meta && day) meta.content = day
    }
  }, [night])

  // split headline into lines: "Камеры видеонаблюдения в Бишкеке" → ["Камеры", "видеонаблюдения", "в Бишкеке"]
  const words = title.split(' ')
  const lines = words.length >= 3 ? [words[0], words[1], words.slice(2).join(' ')] : words.length === 2 ? words : [title]
  const fade = 'transition-colors duration-700'

  return (
    <section ref={area} className="relative isolate overflow-hidden" aria-labelledby="hero-title">
      <div className={clsx('relative', fade, night ? 'bg-night text-white' : 'bg-housing text-lens')}>
        {/* night-vision grain and scanlines */}
        <div
          className={clsx('night-vision pointer-events-none absolute inset-0 transition-opacity duration-700', night ? 'opacity-100' : 'opacity-0')}
          aria-hidden
        />
        <div className="container-x relative">
          <div className="relative grid grid-rows-[minmax(270px,42svh)_auto] py-4 md:grid-rows-[minmax(340px,37svh)_auto] lg:max-h-[900px] lg:min-h-[640px] lg:grid-cols-12 lg:grid-rows-1 lg:py-6">
            {/* on-screen display frame */}
            <div className="pointer-events-none absolute inset-x-0 inset-y-4 z-10 lg:inset-y-6">
              <Corner pos="tl" night={night} />
              <Corner pos="tr" night={night} />
              <Corner pos="bl" night={night} />
              <Corner pos="br" night={night} />
              <div className={clsx('osd absolute left-4 top-3 md:left-6 md:top-4 md:text-[13px]', fade, night && 'text-white/85')}>
                <OsdClock />
              </div>
              <div className={clsx('osd absolute right-4 top-3 flex items-center gap-3 md:right-6 md:top-4 md:text-[13px]', fade, night && 'text-white/85')}>
                <span className={clsx('transition-opacity duration-500', night ? 'opacity-100' : 'opacity-0')}>ИК ВКЛ</span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-rec motion-safe:animate-[rec-blink_1.2s_steps(1)_infinite]" />
                  REC
                </span>
              </div>
            </div>

            {/* 3D camera */}
            <div className="relative row-start-1 lg:col-span-7 lg:col-start-6 lg:row-start-1">
              <div className={clsx('absolute inset-0 transition-opacity duration-300', ready3d ? 'opacity-0' : 'opacity-100')}>
                <CameraPoster night={night} />
              </div>
              {show3d && (
                <SceneBoundary>
                  <CameraScene
                    className={clsx(
                      'absolute inset-0 transition-opacity lg:-inset-x-12',
                      // the drawing leaves first, then the model appears: never two cameras at once
                      ready3d ? 'opacity-100 delay-300 duration-500' : 'opacity-0 duration-0',
                    )}
                    night={night}
                    onReady={() => setReady3d(true)}
                  />
                </SceneBoundary>
              )}
              <div
                className="absolute bottom-0 right-2 z-20 motion-safe:animate-[rise_.8s_var(--ease-out-quart)_both] md:bottom-3 md:right-6 lg:bottom-12"
                style={{ animationDelay: '1.1s' }}
              >
                <DayNight night={night} onChange={choose} />
              </div>
            </div>

            {/* copy */}
            <div className="relative z-10 row-start-2 flex flex-col justify-start pb-12 pt-4 md:pb-14 lg:col-span-7 lg:col-start-1 lg:row-start-1 lg:justify-center lg:pb-10 lg:pl-6 lg:pt-16">
              <h1
                id="hero-title"
                className="display text-[clamp(32px,9vw,46px)] font-[660] md:text-[clamp(46px,6.4vw,64px)] lg:text-[clamp(46px,4.6vw,70px)]"
              >
                {lines.map((l, i) => (
                  <span key={i} className="block overflow-hidden pb-[0.06em]">
                    <span
                      className="block motion-safe:animate-[line-up_.9s_var(--ease-out-quart)_both]"
                      style={{ animationDelay: `${0.35 + i * 0.09}s` }}
                    >
                      {l}
                    </span>
                  </span>
                ))}
              </h1>
              <p
                className={clsx(
                  'mt-5 max-w-[34ch] text-[17px] motion-safe:animate-[rise_.8s_var(--ease-out-quart)_both] md:mt-7 md:text-[19px]',
                  fade,
                  night ? 'text-mist/75' : 'text-steel',
                )}
                style={{ animationDelay: '.7s' }}
              >
                {text}
              </p>
              <div
                className="mt-7 flex flex-wrap gap-3 motion-safe:animate-[rise_.8s_var(--ease-out-quart)_both] md:mt-9"
                style={{ animationDelay: '.82s' }}
              >
                <Link href="/catalog" className={clsx('btn', night ? 'bg-white text-lens hover:bg-mist' : 'btn-primary')}>
                  Смотреть {productCount > 0 ? `${productCount} камер` : 'каталог'}
                </Link>
                {whatsapp && (
                  <a href={whatsappUrl(whatsapp, 'Здравствуйте! Помогите подобрать камеры.')} target="_blank" rel="noopener" className="btn btn-wa">
                    <WhatsAppIcon /> Подобрать в WhatsApp
                  </a>
                )}
              </div>
              {stats.length > 0 && (
                <dl
                  className="mt-10 grid max-w-xl grid-cols-3 gap-4 motion-safe:animate-[rise_.8s_var(--ease-out-quart)_both] md:mt-14"
                  style={{ animationDelay: '.95s' }}
                >
                  {stats.map((s, i) => (
                    <div key={i} className={clsx('border-t pt-3', fade, night ? 'border-white/15' : 'border-line')}>
                      <dt className="sr-only">{s.label}</dt>
                      <dd className="display text-[22px] font-[620] md:text-[28px]">{s.value}</dd>
                      <dd className={clsx('mt-1 text-[13px] leading-snug md:text-[14px]', fade, night ? 'text-mist/60' : 'text-steel')}>{s.label}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </div>
      </div>

      <DetectionBox area={area} />

      {brands.length > 0 && (
        <div className="border-y border-line bg-panel/60">
          <div className="container-x no-scrollbar flex items-center gap-x-10 overflow-x-auto py-5">
            <span className="shrink-0 text-[14px] text-steel">Официальная гарантия</span>
            {brands.map((b) => (
              <Link
                key={b.slug}
                href={`/catalog?brand=${b.slug}`}
                className="display shrink-0 text-[20px] font-[620] text-lens/80 transition-colors hover:text-lens"
              >
                {b.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
