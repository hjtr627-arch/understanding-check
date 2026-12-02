import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CLASS_NAME, CLASS_SIZE, NEEDS_HELP_MAX, SCHOOL_NAME } from '../config'
import { COLOR_HEX, GROUPS } from '../scores'
import {
  average,
  isSameDay,
  summarizeStudents,
  summarizeUnits,
  type StudentSummary,
} from '../stats'
import {
  currentTeacherEmail,
  fetchAnswers as fetchAnswersRemote,
  fetchWeekTitles,
  signOut,
} from '../supabase'
import type { Answer, Week } from '../types'

type Props = {
  week: Week
  onUpload: () => void
  onClose: () => void
  onSignOut: () => void
}

/** 평균(2.5 같은 소수)도 반올림해 세 묶음 중 하나의 색을 고른다. */
const groupColor = (score: number) =>
  COLOR_HEX[(GROUPS.find((g) => g.test(Math.round(score))) ?? GROUPS[1]).color]

const ALL = '__all__'

/** 교사 대시보드: 학습 현황 → 단원별 이해도 → 학생 분포도 → 학생 리스트 */
export default function TeacherDashboard({ week, onUpload, onClose, onSignOut }: Props) {
  const [answers, setAnswers] = useState<Answer[]>([])
  const [now, setNow] = useState(() => new Date())
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  // 어느 주를 볼지. ALL이면 1년치 전체
  const [selected, setSelected] = useState(week.title)
  const [titles, setTitles] = useState<string[]>([week.title])

  // 지금까지 올린 주간학습안내 목록
  useEffect(() => {
    void fetchWeekTitles()
      .then((list) => setTitles([...new Set([week.title, ...list])]))
      .catch(() => {})
  }, [week.title])

  // Supabase에서 고른 주(또는 1년 전체)의 반 기록을 받아 온다.
  // 기간을 빨리 바꿔도 마지막으로 고른 것의 결과만 화면에 쓴다.
  const latest = useRef('')
  const fetchAnswers = useCallback((which: string) => {
    latest.current = which
    return fetchAnswersRemote(which === ALL ? undefined : which)
      .then((list) => {
        if (latest.current !== which) return
        setAnswers(list)
        setNow(new Date())
        setStatus('ready')
      })
      .catch((e: unknown) => {
        if (latest.current !== which) return
        setError(e instanceof Error ? e.message : '')
        setStatus('error')
      })
  }, [])
  useEffect(() => {
    void fetchAnswers(week.title)
  }, [fetchAnswers, week.title])
  const load = (which = selected) => {
    setSelected(which)
    setStatus('loading')
    void fetchAnswers(which)
  }

  const subjects = useMemo(() => {
    const order = ['국어', '수학', '사회', '과학', '영어', '도덕', '음악', '미술', '체육']
    const set = new Set([...answers.map((a) => a.subject), ...week.lessons.map((l) => l.subject)])
    return [...set].sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99))
  }, [answers, week])

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold">
            {SCHOOL_NAME} {CLASS_NAME} · 이해도 대시보드
          </h1>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onUpload}
              className="bg-brand rounded-full px-4 py-1.5 text-sm font-semibold text-white"
            >
              주간학습안내 올리기
            </button>
            <button
              type="button"
              onClick={() => load()}
              className="rounded-full bg-slate-100 px-4 py-1.5 text-sm font-semibold"
            >
              새로 고침
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-slate-100 px-4 py-1.5 text-sm font-semibold"
            >
              학생 화면으로
            </button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label htmlFor="week-pick" className="font-semibold">
            볼 기간
          </label>
          <select
            id="week-pick"
            value={selected}
            onChange={(e) => load(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5"
          >
            {titles.map((t) => (
              <option key={t} value={t}>
                {t}
                {t === week.title ? ' (지금 시간표)' : ''}
              </option>
            ))}
            <option value={ALL}>1년 전체</option>
          </select>
        </div>
        <p className="mt-2 text-sm text-slate-500">
          {currentTeacherEmail()} 로그인 ·{' '}
          <button
            type="button"
            onClick={() => {
              signOut()
              onSignOut()
            }}
            className="underline"
          >
            로그아웃
          </button>
        </p>
      </Card>

      {status === 'loading' && (
        <Card>
          <p className="py-6 text-center text-slate-500">
            {selected === ALL
              ? '1년치 기록을 불러오는 중입니다… 기록이 많으면 조금 걸립니다.'
              : '기록을 불러오는 중입니다…'}
          </p>
        </Card>
      )}
      {status === 'error' && (
        <Card>
          <p className="text-score-red py-4 text-center">
            기록을 불러오지 못했습니다. 인터넷 연결을 확인하고 [새로 고침]을 눌러 주세요. ({error})
          </p>
        </Card>
      )}
      {status === 'ready' && (
        <>
          <TodayStatus answers={answers} now={now} />
          <UnitAnalysis answers={answers} subjects={subjects} />
          <StudentDistribution answers={answers} subjects={subjects} />
          <StudentList answers={answers} />
        </>
      )}
    </div>
  )
}

/* ---------------- 1. 학습 현황 ---------------- */
function TodayStatus({ answers, now }: { answers: Answer[]; now: Date }) {
  const [open, setOpen] = useState(false)
  const today = answers.filter((a) => isSameDay(a.savedAt, now))
  const counts = new Map<number, number>()
  for (const a of today) counts.set(a.studentNumber, (counts.get(a.studentNumber) ?? 0) + 1)
  const joined = counts.size
  const rate = Math.round((joined / CLASS_SIZE) * 100)
  const stamp = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} 기준`

  return (
    <Card title="학습 현황" right={<span className="text-sm text-slate-400">{stamp}</span>}>
      <div className="grid gap-6 sm:grid-cols-2 sm:divide-x sm:divide-slate-200">
        <div className="flex items-center justify-around">
          <span className="font-semibold">오늘의 참여율</span>
          <Ring percent={rate} />
        </div>
        <div className="flex items-center justify-around">
          <span className="font-semibold">오늘의 참여 인원</span>
          <span className="text-2xl font-bold">
            <span className="text-brand">{joined}</span>/{CLASS_SIZE}명
          </span>
        </div>
      </div>
      <div className="mt-4 text-center">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="rounded-full border border-slate-300 px-4 py-1 text-sm font-semibold"
        >
          학생별 오늘 현황 {open ? '접기 ▲' : '보기 ▼'}
        </button>
      </div>
      {open && (
        <div className="mt-4 grid grid-cols-6 gap-2 sm:grid-cols-10">
          {Array.from({ length: CLASS_SIZE }, (_, i) => i + 1).map((n) => {
            const c = counts.get(n) ?? 0
            return (
              <div
                key={n}
                title={c ? `${n}번: 오늘 ${c}번 기록` : `${n}번: 오늘 기록 없음`}
                className={`rounded-lg py-2 text-center text-sm font-semibold ${c ? 'bg-brand/10 text-brand' : 'bg-slate-100 text-slate-400'}`}
              >
                {n}번<span className="block text-xs font-normal">{c ? `${c}번` : '-'}</span>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}

function Ring({ percent }: { percent: number }) {
  const r = 30
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 80 80" className="size-20" role="img" aria-label={`참여율 ${percent}%`}>
      <circle cx="40" cy="40" r={r} fill="none" stroke="#e2e8f0" strokeWidth="8" />
      <circle
        cx="40"
        cy="40"
        r={r}
        fill="none"
        stroke="var(--color-brand)"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={`${(percent / 100) * c} ${c}`}
        transform="rotate(-90 40 40)"
      />
      <text x="40" y="46" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0f172a">
        {percent}%
      </text>
    </svg>
  )
}

/* ---------------- 2. 단원별 이해도 분석 ---------------- */
function UnitAnalysis({ answers, subjects }: { answers: Answer[]; subjects: string[] }) {
  const [subject, setSubject] = useState(subjects[0] ?? '')
  const [openUnit, setOpenUnit] = useState<string | null>(null)
  const units = summarizeUnits(answers.filter((a) => a.subject === subject))

  return (
    <Card title="단원별 이해도 분석">
      <Tabs
        items={subjects}
        value={subject}
        onChange={(s) => {
          setSubject(s)
          setOpenUnit(null)
        }}
      />
      {units.length === 0 ? (
        <Empty>이 과목은 아직 기록이 없습니다.</Empty>
      ) : (
        <ul className="divide-y divide-slate-100">
          {units.map((u, i) => {
            const rate = Math.round((u.students.length / CLASS_SIZE) * 100)
            const open = openUnit === u.unit
            return (
              <li key={u.unit}>
                <button
                  type="button"
                  onClick={() => setOpenUnit(open ? null : u.unit)}
                  aria-expanded={open}
                  className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 py-3 text-left"
                >
                  <span className="border-brand text-brand grid size-6 place-items-center rounded border text-xs font-bold">
                    {i + 1}
                  </span>
                  <span className="min-w-40 flex-1 font-semibold">
                    {u.unit.replace(/^\d+\.\s*/, '')}
                  </span>
                  <span className="flex items-center gap-2 text-sm text-slate-600">
                    <span className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
                      <span
                        className="bg-brand block h-full rounded-full"
                        style={{ width: `${rate}%` }}
                      />
                    </span>
                    참여율 <strong className="text-brand">{rate}%</strong>
                  </span>
                  <span className="text-sm text-slate-600">
                    평균 <strong>{u.avg.toFixed(1)}</strong>점
                  </span>
                  <span className="text-sm text-slate-600">
                    지도 필요{' '}
                    <strong className={u.needsHelp.length ? 'text-score-red' : ''}>
                      {u.needsHelp.length}명
                    </strong>
                  </span>
                  <span className="text-brand">{open ? '▲' : '›'}</span>
                </button>
                {open && <UnitDetail unit={u} />}
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

function UnitDetail({ unit }: { unit: ReturnType<typeof summarizeUnits>[number] }) {
  const questions = unit.answers.filter((a) => a.question)
  return (
    <div className="mb-4 space-y-4 rounded-xl bg-slate-50 p-4">
      {unit.needsHelp.length > 0 && (
        <p className="text-sm">
          <strong className="text-score-red">지도 필요(평균 {NEEDS_HELP_MAX}점 이하):</strong>{' '}
          {unit.needsHelp.map((n) => `${n}번`).join(', ')}
        </p>
      )}
      <div className="space-y-3">
        {unit.lessons.map((l) => (
          <div key={l.key}>
            <p className="mb-1 text-sm font-semibold">{l.label}</p>
            <ScoreStack scores={l.answers.map((a) => a.score)} />
            <p className="mt-1 text-xs text-slate-500">
              {GROUPS.map((g) => {
                const who = l.answers
                  .filter((a) => g.test(a.score))
                  .map((a) => a.studentNumber)
                  .sort((x, y) => x - y)
                return who.length ? `${g.label}: ${who.join(', ')}번` : null
              })
                .filter(Boolean)
                .join(' / ')}
            </p>
          </div>
        ))}
      </div>
      <div>
        <p className="mb-1 text-sm font-semibold">궁금한 점 {questions.length}개</p>
        {questions.length === 0 ? (
          <p className="text-sm text-slate-500">남긴 궁금한 점이 없습니다.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {questions.map((a) => (
              <li
                key={`${a.lessonId}-${a.studentNumber}`}
                className="rounded-lg bg-white px-3 py-2"
              >
                <strong>{a.studentNumber}번</strong> ({a.day} {a.period}교시) {a.question}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

/** 빨강·노랑·초록 인원을 한 줄 막대로. 조각 사이 2px 틈. */
function ScoreStack({ scores }: { scores: number[] }) {
  const total = scores.length
  return (
    <div
      className="flex h-5 gap-0.5 overflow-hidden rounded"
      role="img"
      aria-label={GROUPS.map((g) => `${g.label} ${scores.filter(g.test).length}명`).join(', ')}
    >
      {GROUPS.map((g) => {
        const n = scores.filter(g.test).length
        if (!n) return null
        return (
          <div
            key={g.color}
            title={`${g.label}: ${n}명`}
            className="grid place-items-center text-xs font-semibold text-white"
            style={{ width: `${(n / total) * 100}%`, background: COLOR_HEX[g.color] }}
          >
            {n}
          </div>
        )
      })}
    </div>
  )
}

/* ---------------- 3. 학생 분포도 ---------------- */
function StudentDistribution({ answers, subjects }: { answers: Answer[]; subjects: string[] }) {
  const tabs = ['과목 전체', ...subjects]
  const [tab, setTab] = useState(tabs[0])
  const [hover, setHover] = useState<StudentSummary | null>(null)
  const list = tab === '과목 전체' ? answers : answers.filter((a) => a.subject === tab)
  const students = summarizeStudents(list, CLASS_SIZE)

  const left = 34
  const step = 20
  const w = left + CLASS_SIZE * step + 10
  const top = 10
  const plotH = 160
  const y = (v: number) => top + ((5 - v) / 4) * plotH
  const x = (n: number) => left + (n - 0.5) * step

  return (
    <Card
      title="학생 분포도"
      right={<span className="text-sm text-slate-400">번호별 평균 이해도</span>}
    >
      <Tabs items={tabs} value={tab} onChange={setTab} />
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${w} ${top + plotH + 30}`}
          style={{ minWidth: 560, width: '100%' }}
          role="img"
          aria-label="번호별 평균 이해도 분포"
        >
          {[1, 2, 3, 4, 5].map((t) => (
            <g key={t}>
              <line x1={left} x2={w - 4} y1={y(t)} y2={y(t)} stroke="#e2e8f0" />
              <text x={left - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#94a3b8">
                {t}
              </text>
            </g>
          ))}
          <rect
            x={left}
            y={y(NEEDS_HELP_MAX)}
            width={w - left - 4}
            height={y(1) - y(NEEDS_HELP_MAX)}
            fill={COLOR_HEX.red}
            opacity="0.06"
          />
          {students.map((s) => (
            <g key={s.number} onMouseEnter={() => setHover(s)} onClick={() => setHover(s)}>
              <rect
                x={x(s.number) - step / 2}
                y={top}
                width={step}
                height={plotH + 26}
                fill="transparent"
              />
              {s.count > 0 && (
                <circle
                  cx={x(s.number)}
                  cy={y(s.avg)}
                  r={hover?.number === s.number ? 7 : 5}
                  fill={groupColor(s.avg)}
                  stroke="white"
                  strokeWidth="2"
                />
              )}
              <text
                x={x(s.number)}
                y={top + plotH + 22}
                textAnchor="middle"
                fontSize="10"
                fill={s.count ? '#334155' : '#cbd5e1'}
              >
                {s.number}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <p className="mt-2 min-h-6 text-sm text-slate-700" role="status">
        {hover
          ? hover.count
            ? `${hover.number}번: 평균 ${hover.avg.toFixed(1)}점 · 기록 ${hover.count}번 · 어려움 ${hover.hard}번`
            : `${hover.number}번: 아직 기록이 없습니다.`
          : '점을 누르면 학생 정보가 나옵니다. 연한 빨간 띠는 지도 필요 구간입니다.'}
      </p>
    </Card>
  )
}

/* ---------------- 4. 학생 리스트 ---------------- */
type Sort = 'number' | 'avg' | 'count'

function StudentList({ answers }: { answers: Answer[] }) {
  const [sort, setSort] = useState<Sort>('number')
  const [open, setOpen] = useState<number | null>(null)
  const students = summarizeStudents(answers, CLASS_SIZE)
  const sorted = [...students].sort((a, b) =>
    sort === 'avg'
      ? (a.count ? a.avg : 99) - (b.count ? b.avg : 99)
      : sort === 'count'
        ? b.count - a.count
        : a.number - b.number,
  )
  const sorts: [Sort, string][] = [
    ['number', '번호순'],
    ['avg', '낮은 평균순'],
    ['count', '기록 많은순'],
  ]

  return (
    <Card
      title="학생 리스트"
      right={
        <div className="flex gap-1">
          {sorts.map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setSort(k)}
              aria-pressed={sort === k}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${sort === k ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600'}`}
            >
              {label}
            </button>
          ))}
        </div>
      }
    >
      {answers.length === 0 ? (
        <Empty>아직 기록한 학생이 없습니다.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="p-2">번호</th>
                <th className="p-2">기록</th>
                <th className="p-2">평균</th>
                <th className="p-2">어려움</th>
                <th className="p-2">궁금한 점</th>
                <th className="p-2">마지막 기록</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((s) => (
                <StudentRow
                  key={s.number}
                  s={s}
                  open={open === s.number}
                  onToggle={() => setOpen(open === s.number ? null : s.number)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

function StudentRow({
  s,
  open,
  onToggle,
}: {
  s: StudentSummary
  open: boolean
  onToggle: () => void
}) {
  const last = s.last ? new Date(s.last) : null
  return (
    <>
      <tr
        onClick={s.count ? onToggle : undefined}
        className={`border-b border-slate-100 ${s.count ? 'cursor-pointer hover:bg-slate-50' : 'text-slate-400'}`}
      >
        <td className="p-2 font-semibold">{s.number}번</td>
        <td className="p-2">{s.count}번</td>
        <td className="p-2">
          {s.count ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-full"
                style={{ background: groupColor(s.avg) }}
                aria-hidden
              />
              {s.avg.toFixed(1)}
            </span>
          ) : (
            '-'
          )}
        </td>
        <td className={`p-2 ${s.hard ? 'text-score-red font-semibold' : ''}`}>{s.hard}번</td>
        <td className="p-2">{s.questions}개</td>
        <td className="p-2">
          {last
            ? `${last.getMonth() + 1}/${last.getDate()} ${last.getHours()}:${String(last.getMinutes()).padStart(2, '0')}`
            : '-'}
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={6} className="bg-slate-50 p-3">
            <ul className="space-y-1">
              {s.answers.map((a) => (
                <li key={a.lessonId} className="flex gap-2">
                  <span
                    className="grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold text-white"
                    style={{ background: groupColor(a.score) }}
                  >
                    {a.score}
                  </span>
                  <span>
                    {a.day} {a.period}교시 · {a.subject} · {a.content}
                    {a.question && <span className="text-brand"> / 궁금한 점: {a.question}</span>}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-slate-500">
              평균 {average(s.answers.map((a) => a.score)).toFixed(1)}점
            </p>
          </td>
        </tr>
      )}
    </>
  )
}

/* ---------------- 공통 ---------------- */
function Card({
  title,
  right,
  children,
}: {
  title?: string
  right?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      {title && (
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold">{title}</h2>
          {right}
        </div>
      )}
      {children}
    </section>
  )
}

function Tabs({
  items,
  value,
  onChange,
}: {
  items: string[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div
      className="-mx-5 mb-2 flex gap-1 overflow-x-auto border-b border-slate-200 px-5"
      role="tablist"
    >
      {items.map((t) => (
        <button
          key={t}
          type="button"
          role="tab"
          aria-selected={t === value}
          onClick={() => onChange(t)}
          className={`shrink-0 border-b-2 px-3 py-2 text-sm ${t === value ? 'border-brand text-brand font-bold' : 'border-transparent text-slate-500'}`}
        >
          {t}
        </button>
      ))}
    </div>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-slate-500">{children}</p>
}
