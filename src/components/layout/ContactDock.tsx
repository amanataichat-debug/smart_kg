'use client'
import clsx from 'clsx'
import { MessageCircle, Phone, X } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { WhatsAppIcon } from '../icons'
import { telHref } from '@/lib/format'
import { whatsappUrl } from '@/lib/whatsapp'

/** Floating contact button: WhatsApp, call, online chat. Hidden on product pages on mobile (they have their own bar). */
export function ContactDock({
  phone,
  whatsapp,
  chatLink,
  hasWidget,
}: {
  phone?: string | null
  whatsapp?: string | null
  chatLink?: string | null
  hasWidget: boolean
}) {
  const pathname = usePathname()
  // open state is tied to the page it was opened on, so navigating closes it
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const onProduct = pathname.startsWith('/catalog/')
  // on phones the catalog grid has a "+" in the corner of every card: no floating button there
  const onCatalog = pathname === '/catalog'
  const onCart = pathname === '/cart'
  const dock = useRef<HTMLDivElement>(null)

  // on phones the button slides away while scrolling down (so it never covers a price or the "+" button)
  // and comes back on scrolling up
  useEffect(() => {
    const el = dock.current
    if (!el) return
    delete el.dataset.hidden
    if (window.matchMedia('(min-width: 768px)').matches) return
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      const hide = y > 240 && y > last + 4 && !el.matches(':focus-within')
      if (hide) el.dataset.hidden = '1'
      else if (y < last - 4 || y < 240) delete el.dataset.hidden
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])

  if (onCart) return null

  return (
    <div
      ref={dock}
      className={clsx(
        'fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 transition-[transform,opacity] duration-300 ease-[var(--ease-out-quart)] data-[hidden]:pointer-events-none data-[hidden]:translate-y-24 data-[hidden]:opacity-0 md:bottom-5 md:right-5',
        (onProduct || onCatalog) && 'max-md:hidden',
        hasWidget && 'bottom-24 md:bottom-24',
      )}
    >
      <div
        className={clsx(
          'flex flex-col items-end gap-2 transition-[opacity,transform] duration-200',
          open ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0',
        )}
        aria-hidden={!open}
      >
        {chatLink && (
          <a href={chatLink} target="_blank" rel="noopener" tabIndex={open ? 0 : -1} className="btn btn-sm bg-panel shadow-lg">
            <MessageCircle className="size-[18px]" /> Онлайн-чат
          </a>
        )}
        {phone && (
          <a href={telHref(phone)} tabIndex={open ? 0 : -1} className="btn btn-sm bg-panel shadow-lg">
            <Phone className="size-[18px]" /> Позвонить
          </a>
        )}
        {whatsapp && (
          <a
            href={whatsappUrl(whatsapp, 'Здравствуйте! Хочу подобрать камеры.')}
            target="_blank"
            rel="noopener"
            tabIndex={open ? 0 : -1}
            className="btn btn-sm btn-wa shadow-lg"
          >
            <WhatsAppIcon className="size-[18px]" /> WhatsApp
          </a>
        )}
      </div>
      <button
        type="button"
        onClick={() => setOpenOn(open ? null : pathname)}
        aria-expanded={open}
        aria-label={open ? 'Скрыть контакты' : 'Связаться с нами'}
        className={clsx(
          'grid size-[52px] place-items-center rounded-full shadow-[0_10px_30px_-8px_rgba(13,27,42,.45)] transition-[background-color,transform] duration-150 active:scale-90 md:size-14',
          open ? 'bg-lens text-housing' : 'bg-wa text-white',
        )}
      >
        {open ? <X className="size-6" /> : <WhatsAppIcon className="size-7" />}
      </button>
    </div>
  )
}
