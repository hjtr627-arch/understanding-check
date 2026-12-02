/** 이해도 1~5. 숫자와 신호등 색을 함께 쓴다(1~2 빨강, 3 노랑, 4~5 초록). */
export const SCORES = [
  { value: 1, label: '하나도 모르겠습니다', color: 'red' },
  { value: 2, label: '조금 어렵습니다', color: 'red' },
  { value: 3, label: '반쯤 알겠습니다', color: 'yellow' },
  { value: 4, label: '거의 알겠습니다', color: 'green' },
  { value: 5, label: '친구에게 설명할 수 있습니다', color: 'green' },
] as const

/** 차트에서 쓰는 세 묶음 */
export const GROUPS = [
  { color: 'red', label: '어려움 (1~2점)', test: (v: number) => v <= 2 },
  { color: 'yellow', label: '보통 (3점)', test: (v: number) => v === 3 },
  { color: 'green', label: '잘 앎 (4~5점)', test: (v: number) => v >= 4 },
] as const

export const COLOR_HEX = { red: '#d64545', yellow: '#d99a00', green: '#2e9e5b' } as const

export type ScoreColor = (typeof SCORES)[number]['color']

/** 고르기 전·고른 뒤 버튼 색. Tailwind가 찾을 수 있게 class 이름을 그대로 적는다. */
export const COLOR_CLASS: Record<ScoreColor, { idle: string; picked: string }> = {
  red: {
    idle: 'border-score-red/40 bg-score-red/10 text-score-red',
    picked: 'border-score-red bg-score-red text-white',
  },
  yellow: {
    idle: 'border-score-yellow/50 bg-score-yellow/15 text-amber-800',
    picked: 'border-score-yellow bg-score-yellow text-slate-900',
  },
  green: {
    idle: 'border-score-green/40 bg-score-green/10 text-score-green',
    picked: 'border-score-green bg-score-green text-white',
  },
}

/** 과목마다 늘 같은 색(차트 색은 순서가 아니라 과목을 따른다). 목록에 없는 과목은 회색으로 묶는다. */
export const SUBJECT_COLOR: Record<string, string> = {
  국어: '#257de0',
  수학: '#f47230',
  사회: '#00b894',
  과학: '#f2a600',
  영어: '#ee7fac',
  도덕: '#008a17',
  음악: '#6a4ce2',
  미술: '#ec4647',
}
export const OTHER_COLOR = '#8a8f98'
