'use client'
import { RotateCw } from 'lucide-react'
import Link from 'next/link'
import { useEffect } from 'react'

const RELOAD_KEY = 'smartkg-reloaded-after-update'

/** Shown when a page fails in the browser. After a site update an old tab can ask for files
 * that no longer exist — in that case one automatic reload fixes it. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    const staleBuild = /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|importing a module script failed/i.test(
      `${error.name} ${error.message}`,
    )
    if (staleBuild && !sessionStorage.getItem(RELOAD_KEY)) {
      sessionStorage.setItem(RELOAD_KEY, '1')
      window.location.reload()
    }
  }, [error])

  return (
    <section className="container-x py-24 md:py-32">
      <p className="osd text-steel">Сигнал потерян</p>
      <h1 className="display mt-4 max-w-[16ch] text-[clamp(30px,8.4vw,40px)] font-[660] md:text-[56px]">Страница не загрузилась</h1>
      <p className="mt-5 max-w-[46ch] text-[17px] text-steel">
        Обычно помогает обновить страницу. Если ошибка повторяется, напишите нам — подберём камеры в WhatsApp.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            sessionStorage.removeItem(RELOAD_KEY)
            reset()
            window.location.reload()
          }}
        >
          <RotateCw className="size-5" aria-hidden /> Обновить страницу
        </button>
        <Link href="/catalog" className="btn btn-ghost">Открыть каталог</Link>
      </div>
    </section>
  )
}
