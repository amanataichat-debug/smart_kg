'use client'
import clsx from 'clsx'
import { BatteryMedium, ShieldCheck, ShieldOff, Siren, Signal, Wifi } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { WhatsAppIcon } from '../icons'
import { hhmm, hhmmss, useSecond } from '@/lib/useClock'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { whatsappUrl } from '@/lib/whatsapp'

type Phase = 'idle' | 'walk' | 'seen'
type LogItem = { id: number; at: number; text: string; alarm: boolean }

const WALK_MS = 5600
const SEEN_AT = 1700
const CYCLE_MS = 8600

/* ---------- camera views: simple infrared night scenes ---------- */

function Walker({ seen, armed }: { seen: boolean; armed: boolean }) {
  return (
    <g className="cctv-walker">
      <g className="cctv-bob">
        <circle cx="0" cy="-27" r="3.6" fill="#d5dce2" />
        <path d="M-4.2 -22.5h8.4l1.4 12.5h-11.2Z" fill="#c3ccd4" />
        <path
          className="cctv-leg-a"
          d="M-2.2 -10.5l-1.6 10.5"
          stroke="#b4bec7"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          className="cctv-leg-b"
          d="M2.2 -10.5l1.6 10.5"
          stroke="#b4bec7"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </g>
      {seen && (
        <g>
          <rect
            x="-9"
            y="-34"
            width="18"
            height="36"
            fill="none"
            stroke={armed ? '#ff3b44' : '#9aa6b2'}
            strokeWidth="1.2"
          />
          <rect
            x="-9"
            y="-41"
            width={armed ? 34 : 30}
            height="7"
            fill={armed ? '#ff3b44' : '#5b6773'}
          />
          <text x="-7.5" y="-35.6" fontSize="5" fill="#fff" fontFamily="var(--font-mono)">
            {armed ? 'Человек 96%' : 'Движение'}
          </text>
        </g>
      )}
    </g>
  )
}

function GateView({
  phase,
  cycle,
  armed,
  reduced,
}: {
  phase: Phase
  cycle: number
  armed: boolean
  reduced: boolean
}) {
  return (
    <svg viewBox="0 0 160 100" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <linearGradient id="ad-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141c24" />
          <stop offset="1" stopColor="#26303a" />
        </linearGradient>
        <radialGradient id="ad-lamp" cx="122" cy="30" r="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#dfe6ec" stopOpacity=".55" />
          <stop offset="1" stopColor="#dfe6ec" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="160" height="100" fill="url(#ad-sky)" />
      <path d="M0 64h160v36H0Z" fill="#2c3640" />
      <path d="M58 64h50l26 36H34Z" fill="#37424d" />
      {/* fence */}
      <path d="M0 40h58M108 40h52M0 62h58M108 62h52" stroke="#56626e" strokeWidth="1.4" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={`l${i}`} d={`M${4 + i * 7.5} 38v26`} stroke="#4b5763" strokeWidth="1.6" />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <path key={`r${i}`} d={`M${112 + i * 7.5} 38v26`} stroke="#4b5763" strokeWidth="1.6" />
      ))}
      {/* gate leaves */}
      <rect x="59" y="36" width="24" height="28" fill="none" stroke="#6c7884" strokeWidth="1.4" />
      <rect x="84" y="36" width="24" height="28" fill="none" stroke="#6c7884" strokeWidth="1.4" />
      <path
        d="M65 36v28M71 36v28M77 36v28M90 36v28M96 36v28M102 36v28"
        stroke="#5d6975"
        strokeWidth="1"
      />
      <circle cx="122" cy="30" r="40" fill="url(#ad-lamp)" />
      <rect x="119" y="26" width="6" height="4" rx="1" fill="#e9eef2" />
      {phase !== 'idle' && (
        <g
          key={cycle}
          className={reduced ? undefined : 'cctv-walk'}
          transform={reduced ? 'translate(80 86)' : undefined}
        >
          <Walker seen={phase === 'seen'} armed={armed} />
        </g>
      )}
    </svg>
  )
}

function YardView() {
  return (
    <svg viewBox="0 0 160 100" className="absolute inset-0 size-full" aria-hidden>
      <rect width="160" height="100" fill="#1a232c" />
      <path d="M0 70h160v30H0Z" fill="#2a343e" />
      <path d="M0 18h46v52H0Z" fill="#303b46" />
      <rect x="12" y="30" width="16" height="14" fill="#55616d" />
      <path d="M20 30v14M12 37h16" stroke="#303b46" strokeWidth="1.2" />
      <g className="cctv-sway">
        <path d="M118 70V44" stroke="#3a4651" strokeWidth="3" />
        <circle cx="118" cy="38" r="14" fill="#3b4752" />
        <circle cx="108" cy="46" r="9" fill="#36424d" />
        <circle cx="128" cy="45" r="10" fill="#36424d" />
      </g>
      <g transform="translate(58 62)">
        <path d="M0 14h46v-6l-6-8H10L3 8H0Z" fill="#46525e" />
        <path d="M12 2h24l5 6H8Z" fill="#5a6672" />
        <circle cx="10" cy="15" r="4" fill="#1a232c" />
        <circle cx="36" cy="15" r="4" fill="#1a232c" />
      </g>
    </svg>
  )
}

function DoorView() {
  return (
    <svg viewBox="0 0 160 100" className="absolute inset-0 size-full" aria-hidden>
      <rect width="160" height="100" fill="#1d262f" />
      <path d="M0 80h160v20H0Z" fill="#2d3741" />
      <path d="M40 80h80l8 8H32Z" fill="#3a4550" />
      <rect
        x="62"
        y="28"
        width="36"
        height="52"
        fill="#2a343e"
        stroke="#5a6672"
        strokeWidth="1.4"
      />
      <circle cx="92" cy="56" r="1.6" fill="#a7b1ba" />
      <rect x="104" y="30" width="6" height="8" rx="1.5" fill="#e3e9ee" />
      <circle cx="107" cy="34" r="22" fill="#dfe6ec" opacity=".08" />
      <rect x="22" y="36" width="22" height="18" fill="#3a4550" />
    </svg>
  )
}

function GarageView() {
  return (
    <svg viewBox="0 0 160 100" className="absolute inset-0 size-full" aria-hidden>
      <rect width="160" height="100" fill="#19222b" />
      <path d="M0 78h160v22H0Z" fill="#29333d" />
      <rect x="30" y="26" width="100" height="52" fill="#313c47" />
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M30 ${34 + i * 8}h100`} stroke="#3e4a55" strokeWidth="1.2" />
      ))}
      <g transform="translate(52 64)">
        <path d="M0 18h56v-8l-8-10H8L0 10Z" fill="#4a5662" />
        <rect x="6" y="11" width="9" height="4" rx="1" fill="#7d8892" />
        <rect x="41" y="11" width="9" height="4" rx="1" fill="#7d8892" />
        <rect x="18" y="12" width="20" height="4" rx="1" fill="#2a343e" />
      </g>
    </svg>
  )
}

function Tile({
  name,
  now,
  alert,
  children,
}: {
  name: string
  now: number
  alert?: boolean
  children: React.ReactNode
}) {
  return (
    <div
      className={clsx(
        'cctv-tile relative aspect-[16/10] overflow-hidden rounded-[10px] bg-[#141c24] ring-1 transition-shadow duration-300',
        alert ? 'ring-2 ring-[#ff3b44]' : 'ring-white/10',
      )}
    >
      {children}
      <div className="pointer-events-none absolute inset-x-1.5 top-1 flex items-center justify-between font-mono text-[8px] leading-none text-white/85">
        <span>{name}</span>
        <span className="size-1.5 rounded-full bg-[#ff3b44] motion-safe:animate-[rec-blink_1.2s_steps(1)_infinite]" />
      </div>
      <div className="pointer-events-none absolute bottom-1 left-1.5 font-mono text-[7px] leading-none text-white/60">
        {now ? hhmmss(new Date(now * 1000)) : ' '}
      </div>
    </div>
  )
}

/* ---------- the demo ---------- */

export function AlarmDemo({ whatsapp }: { whatsapp?: string | null }) {
  const [armed, setArmed] = useState(true)
  const [phase, setPhase] = useState<Phase>('idle')
  const [cycle, setCycle] = useState(0)
  const [log, setLog] = useState<LogItem[]>([])
  const [onScreen, setOnScreen] = useState(false)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const root = useRef<HTMLElement>(null)
  const phone = useRef<HTMLDivElement>(null)
  const armedRef = useRef(armed)
  const now = useSecond()

  useEffect(() => {
    armedRef.current = armed
  }, [armed])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // one visit at the gate every few seconds, only while the phone is on screen
  useEffect(() => {
    if (!onScreen) return
    const timers: number[] = []
    const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))
    const run = () => {
      setCycle((c) => c + 1)
      setPhase('walk')
      later(SEEN_AT, () => {
        setPhase('seen')
        const alarm = armedRef.current
        setLog((l) =>
          [
            {
              id: Date.now(),
              at: Date.now(),
              text: alarm ? 'Человек у ворот' : 'Движение у ворот',
              alarm,
            },
            ...l,
          ].slice(0, 3),
        )
      })
      later(WALK_MS, () => setPhase(reduced ? 'seen' : 'idle'))
      if (!reduced) later(CYCLE_MS, run)
    }
    later(500, run)
    return () => timers.forEach(clearTimeout)
  }, [onScreen, reduced])

  const alert = armed && phase === 'seen'

  // the phone buzzes when the alarm arrives
  useEffect(() => {
    if (!alert || reduced) return
    phone.current?.animate(
      [
        { transform: 'translateX(0) rotate(0)' },
        { transform: 'translateX(-5px) rotate(-1.2deg)' },
        { transform: 'translateX(5px) rotate(1.2deg)' },
        { transform: 'translateX(-4px) rotate(-.8deg)' },
        { transform: 'translateX(3px) rotate(.6deg)' },
        { transform: 'translateX(0) rotate(0)' },
      ],
      { duration: 520, easing: 'ease-in-out' },
    )
  }, [alert, reduced, cycle])
  const steps = [
    {
      title: 'Камера замечает человека',
      text: 'Ветки, кошки и тени не считаются.',
      on: phase === 'seen',
    },
    { title: 'Снимок приходит на телефон', text: 'За пару секунд, где бы вы ни были.', on: alert },
    {
      title: 'Включаются сирена и свет',
      text: 'Незваный гость понимает, что его видят.',
      on: alert,
    },
  ]
  const time = now ? hhmm(new Date(now * 1000)) : ' '

  return (
    <section
      ref={root}
      className="overflow-hidden bg-night py-20 text-mist md:py-28"
      aria-labelledby="alarm-title"
      data-play={onScreen ? 'on' : 'off'}
    >
      {/* phone order: heading and switch, the phone, then the steps; on desktop the phone sits on the right */}
      <div className="container-x grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:grid-rows-[auto_1fr]">
        <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
          <h2 id="alarm-title" className="display text-[36px] font-[640] text-white md:text-[56px]">
            Тревога приходит на телефон
          </h2>
          <p className="mt-5 max-w-[46ch] text-[17px] leading-relaxed text-mist/70">
            Камеры с распознаванием отличают человека от ветки или кошки. Когда дом под охраной, вы
            получаете снимок, а сирена и свет включаются сами. Попробуйте снять и поставить охрану.
          </p>

          <button
            type="button"
            role="switch"
            aria-checked={armed}
            onClick={() => setArmed((a) => !a)}
            className="mt-8 flex items-center gap-4 rounded-full bg-white/[0.06] py-2 pl-2 pr-6 text-left transition-[background-color,transform] duration-200 hover:bg-white/10 active:scale-[0.98]"
          >
            <span
              className={clsx(
                'relative h-9 w-16 shrink-0 rounded-full transition-colors duration-300',
                armed ? 'bg-wa' : 'bg-white/20',
              )}
            >
              <span
                className={clsx(
                  'absolute top-1 grid size-7 place-items-center rounded-full bg-white text-lens shadow transition-transform duration-300 ease-[var(--ease-out-quart)]',
                  armed ? 'translate-x-8' : 'translate-x-1',
                )}
              >
                {armed ? (
                  <ShieldCheck className="size-4" aria-hidden />
                ) : (
                  <ShieldOff className="size-4" aria-hidden />
                )}
              </span>
            </span>
            <span>
              <span className="block text-[17px] font-[600] text-white">
                {armed ? 'Дом под охраной' : 'Охрана снята'}
              </span>
              <span className="block text-[14px] text-mist/60">
                {armed ? 'Нажмите, чтобы снять' : 'Камеры пишут видео без тревог'}
              </span>
            </span>
          </button>
        </div>

        {/* phone */}
        <div className="flex justify-center py-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:items-center lg:justify-end lg:py-0">
          <div ref={phone} className="relative">
            <div
              className={clsx(
                'absolute -inset-10 rounded-full blur-3xl transition-colors duration-500',
                alert ? 'bg-[#ff3b44]/20' : 'bg-transparent',
              )}
              aria-hidden
            />
            <div className="relative w-[270px] rounded-[46px] bg-[#04080d] p-[9px] shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)] ring-1 ring-white/15 min-[400px]:w-[290px] lg:w-[340px] xl:w-[360px]">
              <div
                className={clsx(
                  'relative overflow-hidden rounded-[38px] bg-[#0c141c] pb-5',
                  alert && 'alarm-edge',
                )}
              >
                {/* status bar */}
                <div className="flex items-center justify-between px-6 pb-1 pt-3 text-[12px] font-[600] text-white">
                  <span className="tabular-nums">{time}</span>
                  <span
                    className="absolute left-1/2 top-2.5 h-[22px] w-[84px] -translate-x-1/2 rounded-full bg-black"
                    aria-hidden
                  />
                  <span className="flex items-center gap-1 text-white/90">
                    <Signal className="size-3.5" aria-hidden />
                    <Wifi className="size-3.5" aria-hidden />
                    <BatteryMedium className="size-4" aria-hidden />
                  </span>
                </div>

                {/* app header */}
                <div className="flex items-center justify-between px-4 pb-3 pt-3">
                  <div>
                    <div className="text-[11px] text-white/50">Мой дом</div>
                    <div className="text-[17px] font-[640] text-white">4 камеры</div>
                  </div>
                  <span
                    className={clsx(
                      'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-[600] transition-colors duration-300',
                      alert
                        ? 'bg-[#ff3b44] text-white'
                        : armed
                          ? 'bg-wa/20 text-[#4fd18b]'
                          : 'bg-white/10 text-white/60',
                    )}
                  >
                    {alert ? (
                      <Siren
                        className="size-3.5 motion-safe:animate-[rec-blink_.5s_steps(1)_infinite]"
                        aria-hidden
                      />
                    ) : armed ? (
                      <ShieldCheck className="size-3.5" aria-hidden />
                    ) : (
                      <ShieldOff className="size-3.5" aria-hidden />
                    )}
                    {alert ? 'Тревога' : armed ? 'Под охраной' : 'Снята'}
                  </span>
                </div>

                {/* cameras */}
                <div className="grid grid-cols-2 gap-1.5 px-2.5">
                  <Tile name="Ворота" now={now} alert={alert}>
                    <GateView phase={phase} cycle={cycle} armed={armed} reduced={reduced} />
                  </Tile>
                  <Tile name="Двор" now={now}>
                    <YardView />
                  </Tile>
                  <Tile name="Вход" now={now}>
                    <DoorView />
                  </Tile>
                  <Tile name="Гараж" now={now}>
                    <GarageView />
                  </Tile>
                </div>

                {/* events */}
                <div className="mt-4 px-4">
                  <div className="text-[11px] font-[600] text-white/45">События</div>
                  <ul className="mt-2 space-y-1.5" aria-live="polite">
                    {log.length === 0 && (
                      <li className="text-[12px] text-white/40">Пока всё спокойно</li>
                    )}
                    {log.map((e) => (
                      <li
                        key={e.id}
                        className="flex items-center gap-2 text-[12px] text-white/85 motion-safe:animate-[rise_.35s_var(--ease-out-quart)_both]"
                      >
                        <span
                          className={clsx(
                            'size-1.5 shrink-0 rounded-full',
                            e.alarm ? 'bg-[#ff3b44]' : 'bg-white/40',
                          )}
                          aria-hidden
                        />
                        <span className="tabular-nums text-white/50">{hhmm(new Date(e.at))}</span>
                        <span className="truncate">{e.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* push notification */}
                <div
                  className={clsx(
                    'absolute inset-x-2 top-10 z-20 rounded-[18px] bg-white/95 p-2.5 text-lens shadow-[0_18px_40px_-12px_rgba(0,0,0,.6)] backdrop-blur transition-[transform,opacity] duration-500 ease-[var(--ease-out-quart)]',
                    alert
                      ? 'translate-y-0 opacity-100'
                      : 'pointer-events-none -translate-y-[130%] opacity-0',
                  )}
                  role="status"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[#ff3b44] text-white">
                      <Siren className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between text-[10px] text-steel">
                        <span>Охрана дома</span>
                        <span>сейчас</span>
                      </div>
                      <div className="text-[13px] font-[640] leading-tight">Человек у ворот</div>
                      <div className="text-[11px] leading-snug text-steel">
                        Сирена включена, снимок сохранён
                      </div>
                    </div>
                    <span
                      className="relative h-9 w-12 shrink-0 overflow-hidden rounded-[6px] bg-[#1f2932]"
                      aria-hidden
                    >
                      <span className="absolute bottom-1 left-[18px] h-5 w-2.5 rounded-t-full bg-[#c3ccd4]" />
                      <span className="absolute bottom-0.5 left-3.5 h-7 w-[18px] border border-[#ff3b44]" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="lg:col-start-1 lg:row-start-2">
          <ol className="grid gap-px overflow-hidden rounded-[var(--radius-photo)] bg-white/10 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li
                key={s.title}
                className={clsx(
                  'flex gap-4 bg-night p-4 transition-colors duration-300 sm:block sm:p-5',
                  s.on && 'bg-[#1a0d12]',
                )}
              >
                <span
                  className={clsx(
                    'osd pt-0.5 text-[12px] transition-colors duration-300',
                    s.on ? 'text-[#ff5a62]' : 'text-mist/40',
                  )}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3
                    className={clsx(
                      'text-[16px] font-[600] leading-snug transition-colors duration-300 sm:mt-3',
                      s.on ? 'text-white' : 'text-mist/80',
                    )}
                  >
                    {s.title}
                  </h3>
                  <p className="mt-1 text-[14px] leading-snug text-mist/55">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>

          {whatsapp && (
            <a
              href={whatsappUrl(
                whatsapp,
                'Здравствуйте! Хочу камеры с тревогой на телефон для дома.',
              )}
              target="_blank"
              rel="noopener"
              className="btn btn-wa mt-10"
            >
              <WhatsAppIcon /> Собрать охрану для дома
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
