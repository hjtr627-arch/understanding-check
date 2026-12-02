import { useState, type ReactNode } from 'react'
import { COLOR_HEX, GROUPS, OTHER_COLOR, SUBJECT_COLOR } from '../scores'
import { average, isSameDay } from '../stats'
import type { Answer } from '../types'
import { Donut, ScoreLine, SubjectBars } from './charts'

type Props = { studentNumber: number; weekTitle: string; answers: Answer[]; onBack: () => void }

/** 학생이 자기 기록을 도넛·막대·꺾은선으로 돌아보는 화면 */
export default function MyRecords({ studentNumber, weekTitle, answers, onBack }: Props) {
  const [range, setRange] = useState<'week' | 'all'>('week')
  const allMine = answers
    .filter((a) => a.studentNumber === studentNumber)
    .sort((a, b) => a.savedAt.localeCompare(b.savedAt))

  // 기록이 있는 주를 오래된 순서로. 이번 주는 기록이 없어도 넣는다.
  const weeks = [...new Set(allMine.map((a) => a.weekTitle))]
  if (!weeks.includes(weekTitle)) weeks.push(weekTitle)
  const [shownWeek, setShownWeek] = useState(weekTitle)
  const idx = Math.max(0, weeks.indexOf(shownWeek))
  const viewWeek = weeks[idx]

  // 차트는 고른 한 주 또는 「전체」(1년치 쌓인 기록)만 그린다.
  const mine = range === 'week' ? allMine.filter((a) => a.weekTitle === viewWeek) : allMine

  const slices = GROUPS.map((g) => ({
    label: g.label,
    color: COLOR_HEX[g.color],
    value: mine.filter((a) => g.test(a.score)).length,
  }))

  const bySubject = new Map<string, number[]>()
  for (const a of mine) bySubject.set(a.subject, [...(bySubject.get(a.subject) ?? []), a.score])
  const bars = [...bySubject].map(([label, scores]) => ({
    label,
    count: scores.length,
    value: scores.reduce((s, v) => s + v, 0) / scores.length,
  }))

  const points = mine.map((a) => ({
    label: range === 'week' ? `${a.day}${a.period}` : shortDate(a.savedAt),
    detail: `${a.day}요일 ${a.period}교시 ${a.subject} · ${a.content}`,
    value: a.score,
  }))

  return (
    <section className="mx-auto max-w-2xl">
      <button type="button" onClick={onBack} className="mb-4 text-slate-600 underline">
        ← 시간표로 돌아가기
      </button>
      <h1 className="mb-4 text-2xl font-bold">{studentNumber}번 나의 이해도</h1>

      <div
        className="mb-6 grid grid-cols-2 gap-2 rounded-2xl bg-white p-1 shadow-sm"
        role="tablist"
        aria-label="볼 기간"
      >
        {(
          [
            ['week', '주별'],
            ['all', '전체'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={range === k}
            onClick={() => {
              setRange(k)
              if (k === 'week') setShownWeek(weekTitle)
            }}
            className={`rounded-xl py-2 text-lg font-semibold ${range === k ? 'bg-brand text-white' : 'text-slate-600'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {range === 'week' && (
        <div className="mb-6 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => setShownWeek(weeks[idx - 1])}
            className="rounded-xl bg-white px-4 py-2 font-semibold shadow-sm disabled:opacity-30"
          >
            ◀ 지난주
          </button>
          <p className="text-center font-bold">
            {viewWeek}
            {viewWeek === weekTitle && (
              <span className="text-brand block text-sm font-normal">이번 주</span>
            )}
          </p>
          <button
            type="button"
            disabled={idx === weeks.length - 1}
            onClick={() => setShownWeek(weeks[idx + 1])}
            className="rounded-xl bg-white px-4 py-2 font-semibold shadow-sm disabled:opacity-30"
          >
            다음 주 ▶
          </button>
        </div>
      )}

      {mine.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-slate-600 shadow-sm">
          {range === 'week' ? '이 주에 남긴 기록이 아직 없습니다.' : '아직 남긴 기록이 없습니다.'}{' '}
          수업이 끝나면 이해도를 남겨 주세요.
        </p>
      ) : (
        <div className="space-y-6">
          <Summary
            weekTitle={weekTitle}
            label={range === 'week' ? viewWeek : '전체 기간'}
            shown={mine}
            mine={allMine}
          />
          <Card title="얼마나 알았나요?">
            <Donut slices={slices} />
          </Card>
          <Card title="과목별 평균 점수">
            <SubjectBars bars={bars} />
          </Card>
          <Card title="점수가 어떻게 바뀌었나요?">
            <ScoreLine points={points} />
          </Card>
          <Card title="내가 남긴 기록">
            <ul className="divide-y divide-slate-100">
              {[...mine].reverse().map((a) => (
                <li key={a.lessonId} className="flex gap-3 py-2">
                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-full font-bold text-white"
                    style={{ background: COLOR_HEX[GROUPS.find((g) => g.test(a.score))!.color] }}
                  >
                    {a.score}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">
                      {a.day}요일 {a.period}교시 · {a.subject}
                    </span>
                    <span className="block text-sm text-slate-600">{a.content}</span>
                    {a.question && (
                      <span className="text-brand mt-1 block text-sm">궁금한 점: {a.question}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </section>
  )
}

function shortDate(iso: string) {
  const d = new Date(iso)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

/** 맨 위 「학습 분석」 카드: 과목별 기록 비율 + 숫자 세 개 */
function Summary({
  weekTitle,
  label,
  shown,
  mine,
}: {
  weekTitle: string
  label: string
  shown: Answer[]
  mine: Answer[]
}) {
  const counts = new Map<string, number>()
  for (const a of shown) {
    const key = a.subject in SUBJECT_COLOR ? a.subject : '기타'
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const slices = [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([subject, value]) => ({
      label: subject,
      value,
      color: SUBJECT_COLOR[subject] ?? OTHER_COLOR,
    }))
  const thisWeek = mine.filter((a) => a.weekTitle === weekTitle)
  const [now] = useState(() => new Date())
  const today = mine.filter((a) => isSameDay(a.savedAt, now)).length
  const questions = mine.filter((a) => a.question).length

  return (
    <div className="bg-brand overflow-hidden rounded-2xl shadow-sm">
      <div className="flex items-center justify-between px-5 py-3 text-white">
        <h2 className="text-lg font-bold">학습 분석</h2>
        <span className="text-sm text-white/80">{label}</span>
      </div>
      <div className="rounded-t-2xl bg-white p-5">
        <h3 className="mb-3 text-center font-bold">나의 과목별 기록</h3>
        <Donut slices={slices} />
        <div className="mt-5 grid grid-cols-3 divide-x divide-slate-200 text-center">
          <Stat
            label="전체 기록"
            value={`${mine.length}번`}
            note={today ? `오늘 +${today}` : '오늘 0'}
          />
          <Stat
            label="이번 주 평균"
            value={thisWeek.length ? `${average(thisWeek.map((a) => a.score)).toFixed(1)}점` : '-'}
            note={`${thisWeek.length}번 기록`}
          />
          <Stat label="궁금한 점" value={`${questions}개`} note="남긴 질문" />
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="px-2">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      <p className="text-brand text-xs">{note}</p>
    </div>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-bold">{title}</h2>
      {children}
    </div>
  )
}
