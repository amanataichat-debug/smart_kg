import '@fontsource-variable/geologica/full.css'
import '@fontsource-variable/jetbrains-mono'
import './styles.css'
import type { Metadata, Viewport } from 'next'
import { CartProvider } from '@/components/cart/CartProvider'
import { ChatWidget } from '@/components/layout/ChatWidget'
import { ContactDock } from '@/components/layout/ContactDock'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { SmoothScroll } from '@/components/layout/SmoothScroll'
import { getSettings } from '@/lib/data'

export const revalidate = 300

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings()
  const base = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
  return {
    metadataBase: new URL(base),
    title: { default: s.seoTitle || 'Smart KG', template: `%s — ${s.siteName || 'Smart KG'}` },
    description: s.seoDescription || undefined,
    openGraph: { siteName: s.siteName || 'Smart KG', locale: 'ru_KG', type: 'website' },
    icons: { icon: '/icon.svg' },
  }
}

export const viewport: Viewport = { themeColor: '#EEF1F4', width: 'device-width', initialScale: 1 }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings()
  return (
    <html lang="ru">
      <body className="min-h-dvh">
        <CartProvider>
          <SmoothScroll />
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-lens focus:px-4 focus:py-2 focus:text-housing">
            К содержимому
          </a>
          <Header phone={s.phone} whatsapp={s.whatsapp} siteName={s.siteName || 'Smart KG'} />
          <main id="main">{children}</main>
          <Footer s={s} />
          <ContactDock phone={s.phone} whatsapp={s.whatsapp} chatLink={s.chatLink} hasWidget={Boolean(s.chatWidgetCode)} />
          {s.chatWidgetCode && <ChatWidget code={s.chatWidgetCode} />}
        </CartProvider>
      </body>
    </html>
  )
}
