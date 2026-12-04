import { Clock, MapPin, Phone } from 'lucide-react'
import type { SiteSetting } from '@/payload-types'
import { WhatsAppIcon } from '../icons'
import { telHref } from '@/lib/format'
import { whatsappUrl } from '@/lib/whatsapp'

export function MapEmbed({ s, className = '' }: { s: SiteSetting; className?: string }) {
  const lat = s.lat ?? 42.8746
  const lng = s.lng ?? 74.5698
  return (
    <div className={`relative overflow-hidden rounded-[var(--radius-photo)] bg-[#dfe4ea] ${className}`}>
      <iframe
        title={`Карта: ${s.address ?? ''}`}
        src={`https://maps.google.com/maps?q=${lat},${lng}&z=16&hl=ru&output=embed`}
        className="absolute inset-0 size-full border-0 [filter:grayscale(.45)_contrast(1.05)]"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  )
}

export function ContactBlock({ s, heading = 'Приезжайте посмотреть камеры вживую' }: { s: SiteSetting; heading?: string }) {
  const links = [
    { href: s.link2gis, label: '2ГИС' },
    { href: s.linkGoogle, label: 'Google Maps' },
    { href: s.linkYandex, label: 'Яндекс Карты' },
  ].filter((l) => l.href)
  return (
    <section className="container-x py-20 md:py-28" aria-labelledby="contact-title">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div>
          <h2 id="contact-title" className="display text-[36px] font-[640] md:text-[52px]">{heading}</h2>
          <ul className="mt-8 space-y-5 text-[17px]">
            {s.address && (
              <li className="flex gap-4">
                <MapPin className="mt-1 size-5 shrink-0 text-steel" aria-hidden />
                <div>
                  <div className="font-[560]">{s.address}</div>
                  {s.addressNote && <div className="text-[15px] text-steel">{s.addressNote}</div>}
                  {links.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
                      {links.map((l) => (
                        <a key={l.label} href={l.href!} target="_blank" rel="noopener" className="underline decoration-line decoration-2 underline-offset-4 hover:decoration-lens">
                          {l.label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            )}
            {s.hours && s.hours.length > 0 && (
              <li className="flex gap-4">
                <Clock className="mt-1 size-5 shrink-0 text-steel" aria-hidden />
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
                  {s.hours.map((h) => (
                    <div key={h.id ?? h.days} className="contents">
                      <dt className="text-steel">{h.days}</dt>
                      <dd className="tabular-nums">{h.time}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            )}
            {s.phone && (
              <li className="flex gap-4">
                <Phone className="mt-1 size-5 shrink-0 text-steel" aria-hidden />
                <a href={telHref(s.phone)} className="font-[560]">{s.phone}</a>
              </li>
            )}
          </ul>
          {s.whatsapp && (
            <a href={whatsappUrl(s.whatsapp, 'Здравствуйте! Подскажите, как к вам проехать?')} target="_blank" rel="noopener" className="btn btn-wa mt-9">
              <WhatsAppIcon /> Спросить дорогу в WhatsApp
            </a>
          )}
        </div>
        <MapEmbed s={s} className="min-h-[340px] lg:min-h-[480px]" />
      </div>
    </section>
  )
}
