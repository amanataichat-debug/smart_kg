'use client'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { WhatsAppIcon } from '../icons'
import { SceneBoundary } from './SceneBoundary'
import { whatsappUrl } from '@/lib/whatsapp'

const CameraScene = dynamic(() => import('./CameraScene'), {
  ssr: false,
  loading: () => <div className="absolute inset-0 grid place-items-center"><div className="size-48 rounded-full bg-panel/70 blur-2xl" /></div>,
})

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
    if (!window.matchMedia('(pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, inside = false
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

function Corner({ pos }: { pos: 'tl' | 'tr' | 'bl' | 'br' }) {
  const map = {
    tl: 'left-0 top-0 border-l-[1.5px] border-t-[1.5px] origin-top-left',
    tr: 'right-0 top-0 border-r-[1.5px] border-t-[1.5px] origin-top-right',
    bl: 'left-0 bottom-0 border-l-[1.5px] border-b-[1.5px] origin-bottom-left',
    br: 'right-0 bottom-0 border-r-[1.5px] border-b-[1.5px] origin-bottom-right',
  }
  return (
    <span
      className={`absolute size-6 border-lens/70 motion-safe:animate-[corner_.6s_var(--ease-out-quart)_both] md:size-9 ${map[pos]}`}
    />
  )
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
  // split headline into lines: "Камеры видеонаблюдения в Бишкеке" → ["Камеры", "видеонаблюдения", "в Бишкеке"]
  const words = title.split(' ')
  const lines =
    words.length >= 3 ? [words[0], words[1], words.slice(2).join(' ')] : words.length === 2 ? words : [title]

  return (
    <section
      ref={area}
      className="relative isolate overflow-hidden"
      aria-labelledby="hero-title"
    >
      <div className="container-x relative">
        <div className="relative grid grid-rows-[minmax(270px,42svh)_auto] py-4 md:grid-rows-[minmax(340px,37svh)_auto] lg:max-h-[900px] lg:min-h-[640px] lg:grid-cols-12 lg:grid-rows-1 lg:py-6">
          {/* on-screen display frame */}
          <div className="pointer-events-none absolute inset-y-4 inset-x-0 z-10 lg:inset-y-6">
            <Corner pos="tl" />
            <Corner pos="tr" />
            <Corner pos="bl" />
            <Corner pos="br" />
            <div className="osd absolute left-4 top-3 md:left-6 md:top-4 md:text-[13px]">
              <OsdClock />
            </div>
            <div className="osd absolute right-4 top-3 flex items-center gap-1.5 md:right-6 md:top-4 md:text-[13px]">
              <span className="size-2 rounded-full bg-rec motion-safe:animate-[rec-blink_1.2s_steps(1)_infinite]" />
              REC
            </div>
            <div className="osd absolute bottom-3 right-4 hidden md:bottom-4 md:right-6 md:block md:text-[13px]">Камера 01</div>
          </div>

          {/* 3D camera */}
          <div className="relative row-start-1 lg:col-span-7 lg:col-start-6 lg:row-start-1">
            <SceneBoundary>
              <CameraScene className="absolute inset-0 lg:-inset-x-12" />
            </SceneBoundary>
          </div>

          {/* copy */}
          <div className="relative z-10 row-start-2 flex flex-col justify-start pb-12 pt-2 md:pb-14 lg:col-span-7 lg:col-start-1 lg:row-start-1 lg:justify-center lg:pb-10 lg:pl-6 lg:pt-16">
            <h1 id="hero-title" className="display text-[clamp(32px,9vw,46px)] font-[660] md:text-[clamp(46px,6.4vw,64px)] lg:text-[clamp(46px,4.6vw,70px)]">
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
              className="mt-5 max-w-[34ch] text-[17px] text-steel motion-safe:animate-[rise_.8s_var(--ease-out-quart)_both] md:mt-7 md:text-[19px]"
              style={{ animationDelay: '.7s' }}
            >
              {text}
            </p>
            <div
              className="mt-7 flex flex-wrap gap-3 motion-safe:animate-[rise_.8s_var(--ease-out-quart)_both] md:mt-9"
              style={{ animationDelay: '.82s' }}
            >
              <Link href="/catalog" className="btn btn-primary">
                Смотреть {productCount > 0 ? `${productCount} камер` : 'каталог'}
              </Link>
              {whatsapp && (
                <a
                  href={whatsappUrl(whatsapp, 'Здравствуйте! Помогите подобрать камеры.')}
                  target="_blank"
                  rel="noopener"
                  className="btn btn-wa"
                >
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
                  <div key={i} className="border-t border-line pt-3">
                    <dt className="sr-only">{s.label}</dt>
                    <dd className="display text-[22px] font-[620] md:text-[28px]">{s.value}</dd>
                    <dd className="mt-1 text-[13px] leading-snug text-steel md:text-[14px]">{s.label}</dd>
                  </div>
                ))}
              </dl>
            )}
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
