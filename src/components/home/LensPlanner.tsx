'use client'
import clsx from 'clsx'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { cameraWord } from '@/lib/format'

/** Typical values for a 4 Мп camera with a 1/3" sensor (DORI: recognise a face, detect a person). */
const LENSES = [
  {
    value: '2.8',
    label: '2.8 мм',
    fov: 100,
    face: 6,
    person: 24,
    text: 'Широкий обзор: весь двор, парковка у дома или торговый зал в одном кадре. Лицо узнаёте вблизи.',
  },
  {
    value: '4',
    label: '4 мм',
    fov: 84,
    face: 9,
    person: 34,
    text: 'Обзор чуть уже, зато лица и номера видно дальше. Подходит для входа, крыльца и коридора.',
  },
  {
    value: 'zoom',
    label: '2.8–12 мм',
    fov: 30,
    face: 20,
    person: 80,
    text: 'Вариофокальный объектив: сужаете обзор и приближаете ворота или въезд, не меняя камеру.',
  },
] as const

type Lens = (typeof LENSES)[number]

// plan: 1 m = 12 units, the yard is about 33 × 25 m
const M = 12
const CAM = { x: 176, y: 172 }
const DIR = -27 // degrees, towards the gate
const PATH = [
  { x: 386, y: 66 },
  { x: 304, y: 92 },
  { x: 232, y: 128 },
  { x: 148, y: 158 },
]
const LEG_LENGTHS = PATH.slice(1).map((p, i) => Math.hypot(p.x - PATH[i].x, p.y - PATH[i].y))
const TOTAL = LEG_LENGTHS.reduce((a, b) => a + b, 0)
const SPEED = 30 // units per second ≈ 2.5 m/s, a brisk walk

const rad = (d: number) => (d * Math.PI) / 180

function wedge(r: number, fov: number) {
  const a1 = rad(DIR - fov / 2)
  const a2 = rad(DIR + fov / 2)
  const x1 = CAM.x + r * Math.cos(a1)
  const y1 = CAM.y + r * Math.sin(a1)
  const x2 = CAM.x + r * Math.cos(a2)
  const y2 = CAM.y + r * Math.sin(a2)
  return `M${CAM.x} ${CAM.y}L${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 ${fov > 180 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}Z`
}

/** Walker position at distance d along the path, ping-ponging between the gate and the door. */
function walkerAt(d: number) {
  let t = d % (TOTAL * 2)
  if (t > TOTAL) t = TOTAL * 2 - t
  for (let i = 0; i < LEG_LENGTHS.length; i++) {
    if (t <= LEG_LENGTHS[i]) {
      const k = t / LEG_LENGTHS[i]
      return {
        x: PATH[i].x + (PATH[i + 1].x - PATH[i].x) * k,
        y: PATH[i].y + (PATH[i + 1].y - PATH[i].y) * k,
      }
    }
    t -= LEG_LENGTHS[i]
  }
  return PATH[PATH.length - 1]
}

type Seen = 'face' | 'person' | 'none'

function seenBy(p: { x: number; y: number }, fov: number, face: number, person: number): Seen {
  const dx = p.x - CAM.x
  const dy = p.y - CAM.y
  const dist = Math.hypot(dx, dy) / M
  let off = (Math.atan2(dy, dx) * 180) / Math.PI - DIR
  off = ((off + 540) % 360) - 180
  if (Math.abs(off) > fov / 2) return 'none'
  if (dist <= face) return 'face'
  if (dist <= person) return 'person'
  return 'none'
}

const SEEN_LABEL: Record<Seen, string> = {
  face: 'Лицо узнаётся',
  person: 'Человек',
  none: 'Вне обзора',
}

export function LensPlanner({ counts }: { counts: Record<string, number> }) {
  const [lens, setLens] = useState<Lens>(LENSES[0])
  const [seen, setSeen] = useState<Seen>('none')
  const root = useRef<HTMLDivElement>(null)
  const far = useRef<SVGPathElement>(null)
  const near = useRef<SVGPathElement>(null)
  const walker = useRef<SVGGElement>(null)
  const faceLabel = useRef<SVGTextElement>(null)
  // current (animated) optics, shared between the tween and the walk loop
  const optics = useRef({ fov: LENSES[0].fov, face: LENSES[0].face, person: LENSES[0].person })
  const target = useRef<Lens>(LENSES[0])

  useEffect(() => {
    target.current = lens
  }, [lens])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let last = performance.now()
    let walked = TOTAL * 0.35
    let shown: Seen | null = null
    let running = false

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const o = optics.current
      const t = target.current
      const k = reduced ? 1 : 1 - Math.exp(-dt * 7)
      o.fov += (t.fov - o.fov) * k
      o.face += (t.face - o.face) * k
      o.person += (t.person - o.person) * k
      far.current?.setAttribute('d', wedge(Math.min(o.person * M, 520), o.fov))
      near.current?.setAttribute('d', wedge(o.face * M, o.fov))
      if (faceLabel.current) {
        const a = rad(DIR + o.fov / 2) + 0.12
        faceLabel.current.setAttribute('x', (CAM.x + o.face * M * Math.cos(a) + 4).toFixed(1))
        faceLabel.current.setAttribute('y', (CAM.y + o.face * M * Math.sin(a) + 4).toFixed(1))
        faceLabel.current.textContent = `${Math.round(o.face)} м`
      }
      if (!reduced) walked += SPEED * dt
      const p = walkerAt(walked)
      walker.current?.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`)
      const s = seenBy(p, o.fov, o.face, o.person)
      if (s !== shown) {
        shown = s
        setSeen(s)
      }
      if (running) raf = requestAnimationFrame(draw)
    }
    const start = () => {
      if (running) return
      running = true
      last = performance.now()
      raf = requestAnimationFrame(draw)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }
    raf = requestAnimationFrame(draw) // first frame, then the loop runs only while the plan is on screen
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), {
      rootMargin: '80px',
    })
    io.observe(el)
    return () => {
      stop()
      io.disconnect()
    }
  }, [])

  const count = counts[lens.value] ?? 0

  return (
    <section className="container-x py-20 md:py-28" aria-labelledby="lens-title">
      {/* phone order: heading and lens switch, the plan, then the numbers; on desktop the plan sits on the right */}
      <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_1fr]">
        <div className="lg:col-start-1 lg:row-start-1">
          <h2 id="lens-title" className="display text-[36px] font-[640] md:text-[56px]">
            Что увидит камера во дворе
          </h2>
          <p className="mt-4 max-w-[44ch] text-[17px] text-steel">
            Объектив решает, что попадёт в кадр. Выберите его и посмотрите, где камера узнает лицо,
            а где только заметит человека.
          </p>

          <div
            role="radiogroup"
            aria-label="Объектив"
            className="mt-8 inline-flex rounded-full bg-panel p-1"
          >
            {LENSES.map((l) => (
              <button
                key={l.value}
                type="button"
                role="radio"
                aria-checked={lens.value === l.value}
                onClick={() => setLens(l)}
                className={clsx(
                  'h-11 rounded-full px-4 text-[15px] font-[560] transition-[background-color,color,transform] duration-200 active:scale-95 min-[400px]:px-5',
                  lens.value === l.value ? 'bg-lens text-housing' : 'text-steel hover:text-lens',
                )}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <div
          ref={root}
          className="relative self-center overflow-hidden rounded-[var(--radius-photo)] bg-panel p-3 shadow-[0_30px_60px_-40px_rgba(13,27,42,.45)] md:p-5 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <svg
            viewBox="0 0 400 300"
            className="block h-auto w-full"
            role="img"
            aria-label={`План двора: объектив ${lens.label}, угол обзора ${lens.fov}°`}
          >
            <defs>
              <pattern id="lp-grid" width={M} height={M} patternUnits="userSpaceOnUse">
                <path d={`M${M} 0H0V${M}`} fill="none" stroke="#e6ebf0" strokeWidth="1" />
              </pattern>
              <clipPath id="lp-yard">
                <rect x="8" y="8" width="384" height="284" rx="10" />
              </clipPath>
              <radialGradient
                id="lp-cone"
                cx={CAM.x}
                cy={CAM.y}
                r="420"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0" stopColor="#e0262f" stopOpacity=".26" />
                <stop offset="1" stopColor="#e0262f" stopOpacity=".04" />
              </radialGradient>
            </defs>

            <rect x="8" y="8" width="384" height="284" rx="10" fill="url(#lp-grid)" />
            {/* driveway, lawn, tree */}
            <g clipPath="url(#lp-yard)">
              <rect x="232" y="40" width="170" height="56" fill="#eef1f4" />
              <rect x="232" y="40" width="56" height="134" fill="#eef1f4" />
              <circle cx="318" cy="222" r="30" fill="#e3ebe2" />
              <circle cx="344" cy="246" r="20" fill="#dbe5d9" />
              <circle cx="58" cy="60" r="22" fill="#e3ebe2" />
              {/* car seen from above */}
              <g transform="translate(316 50)">
                <rect width="52" height="26" rx="8" fill="#c9d1da" />
                <rect x="14" y="4" width="22" height="18" rx="4" fill="#aeb8c4" />
              </g>
            </g>
            {/* fence with the gate on the right */}
            <path
              d="M392 100V282a10 10 0 0 1-10 10H18a10 10 0 0 1-10-10V18A10 10 0 0 1 18 8h364a10 10 0 0 1 10 10v18"
              fill="none"
              stroke="#9aa6b2"
              strokeWidth="2.5"
            />
            <path
              d="M392 36l-14 30M392 100l-14-30"
              stroke="#9aa6b2"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <text x="372" y="122" className="fill-steel font-mono" fontSize="9" textAnchor="end">
              ворота
            </text>

            {/* coverage */}
            <g clipPath="url(#lp-yard)">
              <path
                ref={far}
                d={wedge(LENSES[0].person * M, LENSES[0].fov)}
                fill="url(#lp-cone)"
                stroke="#e0262f"
                strokeOpacity=".35"
                strokeDasharray="3 4"
              />
              <path
                ref={near}
                d={wedge(LENSES[0].face * M, LENSES[0].fov)}
                fill="#e0262f"
                fillOpacity=".18"
                stroke="#e0262f"
                strokeOpacity=".55"
              />
            </g>
            <text ref={faceLabel} className="fill-rec font-mono" fontSize="9" />

            {/* house */}
            <g>
              <rect
                x="22"
                y="172"
                width="154"
                height="108"
                rx="6"
                fill="#0d1b2a"
                fillOpacity=".08"
                stroke="#0d1b2a"
                strokeOpacity=".35"
                strokeWidth="1.5"
              />
              <path d="M22 226h154" stroke="#0d1b2a" strokeOpacity=".18" strokeDasharray="4 4" />
              <rect x="136" y="168" width="20" height="6" rx="2" fill="#0d1b2a" fillOpacity=".35" />
              <text x="40" y="262" className="fill-steel font-mono" fontSize="10">
                дом
              </text>
            </g>

            {/* walker */}
            <g ref={walker} transform={`translate(${PATH[1].x} ${PATH[1].y})`}>
              <circle
                r="11"
                fill="none"
                stroke={seen === 'none' ? '#9aa6b2' : '#e0262f'}
                strokeWidth="1.5"
                strokeDasharray={seen === 'face' ? '0' : '3 3'}
              />
              <circle r="5" fill="#0d1b2a" />
              {seen !== 'none' && (
                <g transform="translate(14 -18)">
                  <rect width={seen === 'face' ? 82 : 52} height="15" rx="2" fill="#e0262f" />
                  <text x="5" y="11" fill="#fff" fontSize="9.5" className="font-mono">
                    {SEEN_LABEL[seen]}
                  </text>
                </g>
              )}
            </g>

            {/* camera on the corner of the house */}
            <g transform={`translate(${CAM.x} ${CAM.y}) rotate(${DIR})`}>
              <rect x="-7" y="-6" width="18" height="12" rx="3" fill="#0d1b2a" />
              <circle cx="11" cy="0" r="3" fill="#e0262f" />
            </g>

            {/* scale */}
            <g transform="translate(22 22)">
              <path d={`M0 0h${5 * M}`} stroke="#556170" strokeWidth="1.5" />
              <path d={`M0 -3v6M${5 * M} -3v6`} stroke="#556170" strokeWidth="1.5" />
              <text x={5 * M + 6} y="3.5" className="fill-steel font-mono" fontSize="9">
                5 м
              </text>
            </g>
          </svg>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-[13px] text-steel">
            <span className="flex items-center gap-2">
              <span className="size-3 rounded-[3px] bg-rec/30 ring-1 ring-rec/60" aria-hidden />
              Узнаёт лицо
            </span>
            <span className="flex items-center gap-2">
              <span
                className="size-3 rounded-[3px] border border-dashed border-rec/60 bg-rec/10"
                aria-hidden
              />
              Видит человека
            </span>
            <span className="ml-auto font-mono text-[12px] text-lens" aria-live="polite">
              Сейчас: {SEEN_LABEL[seen].toLowerCase()}
            </span>
          </div>
        </div>
        <div className="lg:col-start-1 lg:row-start-2">
          <dl className="grid max-w-md grid-cols-3 gap-4">
            {[
              { k: 'Угол обзора', v: `${lens.fov}°` },
              { k: 'Лицо узнаётся', v: `до ${lens.face} м` },
              { k: 'Человек виден', v: `до ${lens.person} м` },
            ].map((x) => (
              <div key={x.k} className="flex flex-col border-t border-line pt-3">
                <dt className="text-[13px] leading-snug text-steel">{x.k}</dt>
                <dd
                  key={lens.value}
                  className="display mt-auto pt-1 text-[22px] font-[620] motion-safe:animate-[rise_.4s_var(--ease-out-quart)_both] md:text-[26px]"
                >
                  {x.v}
                </dd>
              </div>
            ))}
          </dl>
          <p
            key={lens.value}
            className="mt-6 max-w-[46ch] text-[16px] leading-relaxed motion-safe:animate-[rise_.4s_var(--ease-out-quart)_both]"
          >
            {lens.text}
          </p>
          {count > 0 && (
            <Link href={`/catalog?lens=${lens.value}`} className="btn btn-ghost mt-7">
              Показать {cameraWord(count)} {lens.value === 'zoom' ? 'с зумом' : lens.label}
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
