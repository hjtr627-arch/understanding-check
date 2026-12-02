type Props = {
  count: number
  onPick: (studentNumber: number) => void
}

/** 학생이 자기 번호를 고르는 화면 */
export default function NumberPicker({ count, onPick }: Props) {
  const numbers = Array.from({ length: count }, (_, i) => i + 1)

  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="mb-2 text-2xl font-bold">내 번호를 눌러 주세요.</h1>
      <p className="mb-6 text-slate-600">번호를 누르면 이번 주 시간표가 나옵니다.</p>
      <div className="grid grid-cols-5 gap-3 sm:grid-cols-6">
        {numbers.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onPick(n)}
            className="hover:border-brand focus-visible:outline-brand aspect-square rounded-2xl border-2 border-slate-200 bg-white text-2xl font-bold shadow-sm focus-visible:outline-3"
          >
            {n}
          </button>
        ))}
      </div>
    </section>
  )
}
