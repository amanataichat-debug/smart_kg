import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="container-x py-32">
      <p className="osd text-rec">Нет сигнала</p>
      <h1 className="display mt-4 text-[44px] font-[660] md:text-[72px]">Страница не найдена</h1>
      <p className="mt-4 max-w-[40ch] text-steel">Возможно, товар закончился или ссылка устарела. Посмотрите похожие камеры в каталоге.</p>
      <Link href="/catalog" className="btn btn-primary mt-8">Открыть каталог</Link>
    </div>
  )
}
