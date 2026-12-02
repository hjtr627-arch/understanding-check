import { useState } from 'react'

/* 학생이 자기 기록을 보는 작은 차트들. 그림 위에 마우스를 올리거나 누르면 값이 나온다. */

const INK = '#334155' // 글자
const MUTED = '#94a3b8' // 축·보조 글자
const GRID = '#e2e8f0'
const BRAND = '#2f5bd3'

/* ---------- 도넛: 세 묶음이 전체에서 차지하는 몫 ---------- */
export type Slice = { label: string; value: number; color: string }

export function Donut({ slices }: { slices: Slice[] }) {
  const total = slices.reduce((s, x) => s + x.value, 0)
  const r = 70
  const c = 2 * Math.PI * r
  let offset = 0
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
      <svg viewBox="0 0 200 200" className="w-48" role="img" aria-label="이해도 묶음별 비율">
        <circle cx="100" cy="100" r={r} fill="none" stroke={GRID} strokeWidth="28" />
        {slices.map((s) => {
          if (s.value === 0) return null
          const len = (s.value / total) * c
          // 조각 사이 2px 틈(흰 선)으로 경계를 보이게 한다.
          const el = (
            <circle
              key={s.label}
              cx="100"
              cy="100"
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth="28"
              strokeDasharray={`${Math.max(len - 2, 0.5)} ${c - Math.max(len - 2, 0.5)}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 100 100)"
            >
              <title>{`${s.label}: ${s.value}번 (${Math.round((s.value / total) * 100)}%)`}</title>
            </circle>
          )
          offset += len
          return el
        })}
        <text x="100" y="96" textAnchor="middle" fontSize="30" fontWeight="700" fill={INK}>
          {total}
        </text>
        <text x="100" y="120" textAnchor="middle" fontSize="13" fill={MUTED}>
          번 기록
        </text>
      </svg>
      <ul className="space-y-2">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center gap-2 text-slate-700">
            <span className="size-4 shrink-0 rounded" style={{ background: s.color }} aria-hidden />
            <span className="font-semibold">{s.label}</span>
            <span>
              {s.value}번 · {total ? Math.round((s.value / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------- 막대: 과목별 평균 점수 (가로 막대, 0~5) ---------- */
export type Bar = { label: string; value: number; count: number }

export function SubjectBars({ bars }: { bars: Bar[] }) {
  const rowH = 34
  const labelW = 96
  const plotW = 300
  const h = bars.length * rowH + 24
  const x = (v: number) => labelW + (v / 5) * plotW
  return (
    <svg
      viewBox={`0 0 ${labelW + plotW + 48} ${h}`}
      className="w-full"
      role="img"
      aria-label="과목별 평균 이해도"
    >
      {[1, 2, 3, 4, 5].map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={0} y2={h - 20} stroke={GRID} />
          <text x={x(t)} y={h - 4} textAnchor="middle" fontSize="12" fill={MUTED}>
            {t}
          </text>
        </g>
      ))}
      {bars.map((b, i) => {
        const y = i * rowH + 6
        return (
          <g key={b.label}>
            <text
              x={labelW - 10}
              y={y + 15}
              textAnchor="end"
              fontSize="14"
              fontWeight="600"
              fill={INK}
            >
              {b.label}
            </text>
            <rect
              x={labelW}
              y={y}
              width={Math.max(x(b.value) - labelW, 4)}
              height={20}
              rx={4}
              fill={BRAND}
            >
              <title>{`${b.label}: 평균 ${b.value.toFixed(1)}점 (${b.count}번 기록)`}</title>
            </rect>
            <text x={x(b.value) + 6} y={y + 15} fontSize="13" fill={INK}>
              {b.value.toFixed(1)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/* ---------- 꺾은선: 기록한 순서대로 점수가 어떻게 바뀌었나 ---------- */
export type Point = { label: string; detail: string; value: number }

export function ScoreLine({ points }: { points: Point[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const left = 30
  const top = 12
  const plotH = 160
  const step = 56
  const w = left + Math.max(points.length - 1, 1) * step + 40
  const y = (v: number) => top + ((5 - v) / 4) * plotH
  const x = (i: number) => left + 20 + i * step
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join(' ')
  const active = hover !== null ? points[hover] : null

  return (
    <div>
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${w} ${top + plotH + 40}`}
          style={{ minWidth: Math.min(w, 640), width: '100%' }}
          role="img"
          aria-label="기록 순서별 이해도 변화"
        >
          {[1, 2, 3, 4, 5].map((t) => (
            <g key={t}>
              <line x1={left} x2={w - 10} y1={y(t)} y2={y(t)} stroke={GRID} />
              <text x={left - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill={MUTED}>
                {t}
              </text>
            </g>
          ))}
          <path d={path} fill="none" stroke={BRAND} strokeWidth="2" strokeLinejoin="round" />
          {points.map((p, i) => (
            <g key={i} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)}>
              {/* 손가락으로 누르기 쉽게 보이지 않는 큰 원 */}
              <circle cx={x(i)} cy={y(p.value)} r="18" fill="transparent" />
              <circle
                cx={x(i)}
                cy={y(p.value)}
                r={hover === i ? 7 : 5}
                fill={BRAND}
                stroke="white"
                strokeWidth="2"
              />
              <text x={x(i)} y={top + plotH + 24} textAnchor="middle" fontSize="11" fill={MUTED}>
                {p.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <p className="mt-2 min-h-6 text-slate-700" role="status">
        {active
          ? `${active.detail} → ${active.value}점`
          : '점을 누르면 어떤 시간이었는지 나옵니다.'}
      </p>
    </div>
  )
}
