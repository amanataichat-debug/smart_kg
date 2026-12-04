'use client'
import { MapPin } from 'lucide-react'
import { useState } from 'react'

type Props = {
  lat: number
  lng: number
  address?: string | null
  link2gis?: string | null
  linkGoogle?: string | null
  className?: string
}

/**
 * A light drawing of the neighbourhood with the shop pin. The real map (about 1 MB of scripts)
 * loads only when the visitor asks for it, so the page stays fast on mobile data.
 */
export function MapCard({ lat, lng, address, link2gis, linkGoogle, className = '' }: Props) {
  const [live, setLive] = useState(false)
  const gis = link2gis || `https://2gis.kg/bishkek?m=${lng},${lat}%2F17`
  const google = linkGoogle || `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-[var(--radius-photo)] bg-panel ${className}`}
    >
      <div className="relative min-h-[260px] flex-1 bg-[#e4e9ee]">
        {live ? (
          <iframe
            title={`Карта: ${address ?? ''}`}
            src={`https://maps.google.com/maps?q=${lat},${lng}&z=16&hl=ru&output=embed`}
            className="absolute inset-0 size-full border-0 [filter:grayscale(.45)_contrast(1.05)]"
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          <>
            <svg
              className="absolute inset-0 size-full"
              viewBox="0 0 600 420"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden
            >
              <rect width="600" height="420" fill="#e4e9ee" />
              {/* blocks */}
              {[
                [20, 20, 150, 110],
                [200, 20, 170, 110],
                [400, 20, 180, 110],
                [20, 160, 150, 120],
                [400, 160, 180, 120],
                [20, 310, 150, 100],
                [200, 310, 170, 100],
                [400, 310, 180, 100],
              ].map(([x, y, w, h], i) => (
                <rect key={i} x={x} y={y} width={w} height={h} rx="10" fill="#f4f6f8" />
              ))}
              <rect x="200" y="160" width="170" height="120" rx="10" fill="#dfe7dc" />
              {/* streets */}
              <path d="M0 145h600M0 295h600M185 0v420M385 0v420" stroke="#fff" strokeWidth="14" />
              <path
                d="M0 145h600M0 295h600M185 0v420M385 0v420"
                stroke="#d3d9e0"
                strokeWidth="1"
                strokeDasharray="6 8"
              />
              <path d="M-20 420L600 -10" stroke="#fff" strokeWidth="22" />
            </svg>
            {/* pin */}
            <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-full">
              <span
                className="absolute left-1/2 top-full size-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rec/25 motion-safe:animate-ping"
                aria-hidden
              />
              <span className="relative grid size-12 place-items-center rounded-full bg-lens text-white shadow-[0_12px_30px_-10px_rgba(13,27,42,.7)]">
                <MapPin className="size-6" aria-hidden />
              </span>
            </div>
            {address && (
              <div className="absolute left-1/2 top-[calc(44%+18px)] -translate-x-1/2 whitespace-nowrap rounded-full bg-panel px-4 py-2 text-[14px] font-[560] shadow-sm">
                {address}
              </div>
            )}
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-2 p-3 md:p-4">
        <a
          href={gis}
          target="_blank"
          rel="noopener"
          className="btn btn-sm bg-housing hover:bg-lens hover:text-housing"
        >
          Открыть в 2ГИС
        </a>
        <a
          href={google}
          target="_blank"
          rel="noopener"
          className="btn btn-sm bg-housing hover:bg-lens hover:text-housing"
        >
          Google Maps
        </a>
        {!live && (
          <button type="button" onClick={() => setLive(true)} className="btn btn-sm btn-primary">
            Показать карту здесь
          </button>
        )}
      </div>
    </div>
  )
}
