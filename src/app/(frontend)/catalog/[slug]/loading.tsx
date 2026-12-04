/** Shown the moment a camera card is tapped, until the page arrives. */
export default function Loading() {
  return (
    <div className="container-x animate-pulse pb-28 pt-6 md:pt-10" aria-busy="true" aria-label="Загружаем камеру">
      <div className="h-4 w-48 rounded-full bg-line/70" />
      <div className="mt-6 grid gap-10 md:grid-cols-2 md:gap-8 lg:gap-16">
        <div className="aspect-square rounded-[var(--radius-photo)] bg-panel" />
        <div>
          <div className="h-4 w-20 rounded-full bg-line/70" />
          <div className="mt-4 h-8 w-full rounded-lg bg-line/70" />
          <div className="mt-2 h-8 w-3/4 rounded-lg bg-line/70" />
          <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[16px] bg-line/60">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-panel" />
            ))}
          </div>
          <div className="mt-8 h-12 w-44 rounded-lg bg-line/70" />
          <div className="mt-8 h-12 w-full rounded-full bg-line/70" />
        </div>
      </div>
    </div>
  )
}
