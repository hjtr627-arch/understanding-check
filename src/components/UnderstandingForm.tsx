import { useState } from 'react'
import { COLOR_CLASS, SCORES } from '../scores'
import type { Lesson } from '../types'

type Props = {
  lesson: Lesson
  /** 이미 남긴 기록이 있으면 그 점수·궁금한 점으로 시작한다. */
  initial?: { score: number; question: string }
  onSave: (score: number, question: string) => void
  onDone: () => void
}

/**
 * 이해도(1~5)를 누르면 바로 저장한다.
 * 궁금한 점은 저장된 뒤 「궁금한 점도 남길래요」를 눌러야 열린다.
 */
export default function UnderstandingForm({ lesson, initial, onSave, onDone }: Props) {
  const [score, setScore] = useState<number | null>(initial?.score ?? null)
  const [question, setQuestion] = useState(initial?.question ?? '')
  const [askOpen, setAskOpen] = useState(Boolean(initial?.question))
  const [questionSaved, setQuestionSaved] = useState(false)

  function pickScore(value: number) {
    setScore(value)
    onSave(value, question.trim())
  }

  return (
    <section className="mx-auto max-w-2xl">
      <button type="button" onClick={onDone} className="mb-4 text-slate-600 underline">
        ← 시간표로 돌아가기
      </button>

      <div className="mb-6 rounded-2xl bg-white p-4 shadow-sm">
        <p className="text-sm text-slate-500">
          {lesson.day}요일 {lesson.period}교시 · {lesson.subject}
        </p>
        <p className="text-xl font-bold">{lesson.content}</p>
      </div>

      <h2 className="mb-3 text-xl font-bold">오늘 공부한 내용을 얼마나 알겠나요?</h2>
      <div className="mb-4 grid gap-2" role="radiogroup" aria-label="이해도">
        {SCORES.map((s) => {
          const picked = score === s.value
          const cls = COLOR_CLASS[s.color]
          return (
            <button
              key={s.value}
              type="button"
              role="radio"
              aria-checked={picked}
              onClick={() => pickScore(s.value)}
              className={`flex items-center gap-4 rounded-2xl border-2 p-3 text-left text-lg font-semibold ${
                picked ? cls.picked : cls.idle
              }`}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/70 text-2xl text-slate-900">
                {s.value}
              </span>
              {s.label}
            </button>
          )
        })}
      </div>

      {score === null ? (
        <p className="text-center text-slate-500">번호를 누르면 바로 저장됩니다.</p>
      ) : (
        <div className="space-y-4">
          <p
            role="status"
            className="bg-score-green/15 text-score-green rounded-2xl p-3 text-center text-lg font-bold"
          >
            ✓ 저장했습니다. 바꾸고 싶으면 다른 번호를 누르세요.
          </p>

          {!askOpen ? (
            <button
              type="button"
              onClick={() => setAskOpen(true)}
              className="text-brand w-full text-center underline"
            >
              궁금한 점도 남길래요
            </button>
          ) : (
            <div>
              <label className="mb-2 block text-lg font-bold" htmlFor="question">
                궁금한 점
              </label>
              <textarea
                id="question"
                value={question}
                autoFocus
                onChange={(e) => {
                  setQuestion(e.target.value)
                  setQuestionSaved(false)
                }}
                rows={3}
                className="focus:border-brand mb-2 w-full rounded-2xl border-2 border-slate-200 bg-white p-3 text-lg focus:outline-none"
              />
              <button
                type="button"
                disabled={!question.trim() || questionSaved}
                onClick={() => {
                  onSave(score, question.trim())
                  setQuestionSaved(true)
                }}
                className="bg-brand w-full rounded-2xl py-3 text-lg font-bold text-white disabled:bg-slate-300"
              >
                {questionSaved ? '궁금한 점을 남겼습니다' : '궁금한 점 남기기'}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onDone}
            className="w-full rounded-2xl bg-slate-100 py-4 text-xl font-bold"
          >
            다 했어요
          </button>
        </div>
      )}
    </section>
  )
}
