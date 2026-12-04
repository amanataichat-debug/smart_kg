'use client'
import clsx from 'clsx'
import Image from 'next/image'
import { useState } from 'react'

export type GalleryItem = { kind: 'image'; src: string; alt: string } | { kind: 'video'; src: string } | { kind: 'youtube'; id: string }

export function Gallery({ items, title }: { items: GalleryItem[]; title: string }) {
  const [i, setI] = useState(0)
  const cur = items[i]
  return (
    <div className="md:sticky md:top-24">
      <div className="relative aspect-square overflow-hidden rounded-[var(--radius-photo)] bg-panel">
        {!cur && <div className="absolute inset-0 grid place-items-center text-steel">Фото скоро появится</div>}
        {cur?.kind === 'image' && (
          <Image key={cur.src} src={cur.src} alt={cur.alt} fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-contain p-[8%] motion-safe:animate-[rise_.4s_var(--ease-out-quart)_both]" />
        )}
        {cur?.kind === 'video' && <video key={cur.src} src={cur.src} controls playsInline className="absolute inset-0 size-full bg-night object-contain" />}
        {cur?.kind === 'youtube' && (
          <iframe
            key={cur.id}
            className="absolute inset-0 size-full"
            src={`https://www.youtube-nocookie.com/embed/${cur.id}`}
            title={`Видео: ${title}`}
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        )}
      </div>
      {items.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto" role="tablist" aria-label="Фото и видео">
          {items.map((it, idx) => (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={idx === i}
              aria-label={it.kind === 'image' ? `Фото ${idx + 1}` : 'Видео'}
              onClick={() => setI(idx)}
              className={clsx(
                'relative size-20 shrink-0 overflow-hidden rounded-[14px] bg-panel transition-shadow',
                idx === i ? 'shadow-[inset_0_0_0_2px_var(--color-lens)]' : 'hover:shadow-[inset_0_0_0_2px_var(--color-line)]',
              )}
            >
              {it.kind === 'image' ? (
                <Image src={it.src} alt="" fill sizes="80px" className="object-contain p-2" />
              ) : (
                <span className="absolute inset-0 grid place-items-center bg-night text-[13px] text-white">▶ Видео</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
