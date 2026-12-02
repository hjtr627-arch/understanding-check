import type { Lesson } from '../types'

type Props = {
  days: { day: string; date: string }[]
  selectedDay: string
  onSelectDay: (day: string) => void
  lessons: Lesson[]
  answeredIds: Set<string>
  onPick: (lesson: Lesson) => void
}

/** 요일을 고르고, 그날 배운 차시를 고르는 화면 */
export default function LessonPicker({
  days,
  selectedDay,
  onSelectDay,
  lessons,
  answeredIds,
  onPick,
}: Props) {
  const todays = lessons.filter((l) => l.day === selectedDay)

  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-2xl font-bold">방금 배운 시간을 골라 주세요.</h1>

      <div className="mb-5 grid grid-cols-5 gap-2" role="tablist" aria-label="요일">
        {days.map(({ day, date }) => {
          const active = day === selectedDay
          return (
            <button
              key={day}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectDay(day)}
              className={`rounded-xl border-2 py-2 text-lg font-semibold ${
                active
                  ? 'border-brand bg-brand text-white'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              {day}
              <span className="block text-sm font-normal">{date}</span>
            </button>
          )
        })}
      </div>

      <ul className="space-y-3">
        {todays.map((l) => {
          const done = answeredIds.has(l.id)
          return (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => onPick(l)}
                className="hover:border-brand focus-visible:outline-brand flex w-full items-start gap-4 rounded-2xl border-2 border-slate-200 bg-white p-4 text-left shadow-sm focus-visible:outline-3"
              >
                <span className="shrink-0 rounded-lg bg-slate-100 px-2 py-1 text-sm font-semibold text-slate-600">
                  {l.period}교시
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold">{l.subject}</span>
                  <span className="block text-slate-700">{l.content}</span>
                  {l.unit && (
                    <span className="mt-1 block text-sm text-slate-500">
                      {l.unit}
                      {l.lesson && ` (${l.lesson}차시)`}
                    </span>
                  )}
                </span>
                {done && (
                  <span className="bg-score-green/15 text-score-green shrink-0 rounded-full px-3 py-1 text-sm font-semibold">
                    남김
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
