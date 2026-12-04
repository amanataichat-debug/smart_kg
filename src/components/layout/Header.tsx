'use client'
import clsx from 'clsx'
import { Menu, Phone, ShoppingBag, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useCart } from '../cart/CartProvider'
import { LogoMark, WhatsAppIcon } from '../icons'
import { telHref } from '@/lib/format'
import { whatsappUrl } from '@/lib/whatsapp'

const NAV = [
  { href: '/catalog', label: 'Каталог' },
  { href: '/catalog?type=wifi', label: 'Wi-Fi камеры' },
  { href: '/montazh', label: 'Монтаж' },
  { href: '/contacts', label: 'Контакты' },
]

export function Header({ phone, whatsapp, siteName }: { phone?: string | null; whatsapp?: string | null; siteName: string }) {
  const { count, ready } = useCart()
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()

  // open state is tied to the page it was opened on, so navigating closes it
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : ''
  }, [open])

  return (
    <header
      className={clsx(
        'sticky top-0 z-40 transition-[background-color,box-shadow] duration-300',
        scrolled || open ? 'bg-housing/85 shadow-[0_1px_0_var(--color-line)] backdrop-blur-xl' : 'bg-transparent',
      )}
    >
      <div className="container-x flex h-16 items-center gap-6 md:h-[72px]">
        <Link href="/" className="flex items-center gap-2.5" aria-label={`${siteName} — на главную`}>
          <LogoMark className="size-8" />
          <span className="display text-[21px] font-[640]">{siteName}</span>
        </Link>

        <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Основное меню">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={clsx(
                'rounded-full px-4 py-2 text-[15px] transition-colors hover:bg-panel',
                pathname === n.href.split('?')[0] && !n.href.includes('?') && 'bg-panel font-[560]',
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {phone && (
            <a href={telHref(phone)} className="hidden items-center gap-2 px-3 text-[15px] font-[560] xl:flex">
              <Phone className="size-4" aria-hidden />
              {phone}
            </a>
          )}
          {whatsapp && (
            <a
              href={whatsappUrl(whatsapp, 'Здравствуйте! Хочу проконсультироваться по камерам.')}
              target="_blank"
              rel="noopener"
              className="btn btn-wa btn-sm hidden md:inline-flex"
            >
              <WhatsAppIcon className="size-[18px]" />
              Написать
            </a>
          )}
          <Link
            href="/cart"
            className="relative grid size-11 place-items-center rounded-full bg-panel transition-colors hover:bg-lens hover:text-housing"
            aria-label={`Корзина${count ? `, товаров: ${count}` : ''}`}
          >
            <ShoppingBag className="size-5" aria-hidden />
            {ready && count > 0 && (
              <span
                key={count}
                className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-rec px-1 text-[11px] font-[640] leading-5 text-white motion-safe:animate-[pop_.35s_var(--ease-out-quart)]"
              >
                {count}
              </span>
            )}
          </Link>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-full bg-panel lg:hidden"
            onClick={() => setOpenOn(open ? null : pathname)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        data-lenis-prevent
        className={clsx(
          'fixed inset-x-0 bottom-0 top-16 z-30 overflow-y-auto bg-housing transition-[opacity,visibility] duration-200 lg:hidden',
          open ? 'visible opacity-100' : 'invisible opacity-0',
        )}
      >
        <nav className="container-x flex flex-col pt-4" aria-label="Мобильное меню">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="display border-b border-line py-5 text-[32px] font-[600]">
              {n.label}
            </Link>
          ))}
          <div className="mt-8 flex flex-col gap-3">
            {whatsapp && (
              <a href={whatsappUrl(whatsapp)} target="_blank" rel="noopener" className="btn btn-wa">
                <WhatsAppIcon /> Написать в WhatsApp
              </a>
            )}
            {phone && (
              <a href={telHref(phone)} className="btn btn-ghost">
                <Phone className="size-5" /> {phone}
              </a>
            )}
          </div>
        </nav>
      </div>
    </header>
  )
}
