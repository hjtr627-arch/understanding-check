import type { Lesson } from '../types'

/** PDF에서 읽은 글자 조각 하나. x·y는 왼쪽 위 기준(pt). */
export type TextItem = { str: string; x: number; y: number; width: number }

export type ParsedWeek = { title: string; lessons: Lesson[] }

const DAYS = ['월', '화', '수', '목', '금']
const SUBJECTS = ['국어', '수학', '사회', '과학', '영어', '도덕', '음악', '미술', '체육', '실과']
const isSubject = (s: string) => SUBJECTS.includes(s) || s.startsWith('창의적')

/**
 * 시간표형 주간학습안내(요일 × 교시)를 읽는다.
 * 칸마다 「과목 / 단원(차시) / ☞학습 내용 / 쪽」 순서로 적혀 있다고 본다.
 */
export function parseTimetable(raw: TextItem[], today: Date = new Date()): ParsedWeek {
  const items = raw.flatMap(splitWords).filter((i) => i.str.trim() !== '')

  // 1) 요일 칸: 「월」과 그 옆 「(23일)」을 묶어 칸의 가운데를 정한다.
  const dayCols = items
    .filter((i) => DAYS.includes(i.str))
    .map((d) => {
      const date = items.find(
        (i) =>
          Math.abs(i.y - d.y) < 2 &&
          i.x > d.x &&
          i.x - (d.x + d.width) < 15 &&
          /일\)?$/.test(i.str),
      )
      const right = date ? date.x + date.width : d.x + d.width
      return {
        day: d.str,
        date: date ? date.str.replace(/[()]/g, '') : '',
        center: (d.x + right) / 2,
        y: d.y,
      }
    })
    .sort((a, b) => a.center - b.center)
  if (dayCols.length < 2) throw new Error('요일(월~금) 줄을 찾지 못했습니다.')
  const colWidth = (dayCols[dayCols.length - 1].center - dayCols[0].center) / (dayCols.length - 1)
  const tableLeft = dayCols[0].center - colWidth / 2

  // 2) 교시 줄: 과목 이름이 놓인 높이마다 한 줄이 시작된다. 「준비물」 줄 위까지.
  const bottom = items.find((i) => i.str.startsWith('준비물'))?.y ?? Infinity
  const rowTops = uniqueSorted(
    items.filter((i) => isSubject(i.str) && i.x > tableLeft && i.y < bottom).map((i) => i.y),
  )
  const bands = rowTops.map((top, k) => [top, rowTops[k + 1] ?? bottom] as const)

  const lessons: Lesson[] = []
  bands.forEach(([top, end], k) => {
    for (const col of dayCols) {
      const left = col.center - colWidth / 2
      const cell = items.filter(
        (i) => i.y >= top - 1 && i.y < end - 1 && i.x >= left && i.x < left + colWidth - 4,
      )
      if (cell.length === 0) continue
      const lines = toLines(cell)
      const subject = lines[0].replace(/\s+/g, ' ')
      const lesson = parseCell(lines.slice(1).join('\n'))
      lessons.push({
        id: `${col.day}-${k + 1}`,
        day: col.day,
        date: col.date,
        period: k + 1,
        subject,
        ...lesson,
      })
    }
  })

  const head = raw.map((i) => i.str).find((s) => /\(\d+주\)/.test(s)) ?? ''
  const term = head.match(/(\d)학기/)?.[1]
  const weekNo = head.match(/\((\d+)주\)/)?.[1]
  // 학년도: 3월에 시작한다(1~2월은 지난 학년도). 해마다 같은 「2학기 17주」가 섞이지 않게 붙인다.
  const schoolYear = today.getMonth() < 2 ? today.getFullYear() - 1 : today.getFullYear()
  const name = weekNo ? `${term ? `${term}학기 ` : ''}${weekNo}주` : '이번 주'
  return { title: `${schoolYear}학년도 ${name}`, lessons }
}

/** 한 칸의 글을 단원·차시·학습 내용·쪽으로 나눈다. */
function parseCell(text: string) {
  let body = joinLines(text)
  let pages = ''
  const pageMatch = body.match(/\s*([\d~()]+쪽)\s*$/)
  if (pageMatch) {
    pages = pageMatch[1]
    body = body.slice(0, pageMatch.index).trim()
  }
  body = body.replace(/\s*동아리활동$/, '')
  const m = body.match(/^(.*?)\((\d+)\/(\d+)\)\s*(.*)$/s)
  const unit = m ? m[1].trim() : ''
  const lesson = m ? `${m[2]}/${m[3]}` : ''
  const content = (m ? m[4] : body).replace(/^☞\s*/, '').replace(/\s+/g, ' ').trim()
  return { unit, lesson, content, pages }
}

/** 칸 안에서 줄이 바뀐 곳을 잇는다. 한 글자만 넘어간 줄은 앞 단어에 붙인다. */
function joinLines(text: string) {
  return text
    .split('\n')
    .reduce((acc, line) => {
      if (!acc) return line
      const first = line.split(' ')[0]
      const glue = first.length === 1 && /[가-힣]/.test(first) ? '' : ' '
      return acc + glue + line
    }, '')
    .trim()
}

/** 높이가 비슷한 조각끼리 한 줄로 묶는다. */
function toLines(cell: TextItem[]) {
  const sorted = [...cell].sort((a, b) => a.y - b.y || a.x - b.x)
  const lines: TextItem[][] = []
  for (const it of sorted) {
    const last = lines[lines.length - 1]
    if (last && Math.abs(last[0].y - it.y) <= 3) last.push(it)
    else lines.push([it])
  }
  return lines.map((l) =>
    l
      .sort((a, b) => a.x - b.x)
      .map((i) => i.str)
      .join(' '),
  )
}

function uniqueSorted(values: number[]) {
  const out: number[] = []
  for (const v of [...values].sort((a, b) => a - b)) {
    if (out.length === 0 || v - out[out.length - 1] > 3) out.push(v)
  }
  return out
}

/** 띄어쓰기가 들어 있는 조각은 단어마다 나눈다(위치는 글자 수 비율로 어림). */
function splitWords(item: TextItem): TextItem[] {
  const words = item.str.split(/(\s+)/)
  if (words.length <= 1) return [item]
  const total = item.str.length || 1
  let offset = 0
  const out: TextItem[] = []
  for (const w of words) {
    if (w.trim()) {
      out.push({
        str: w,
        x: item.x + (item.width * offset) / total,
        y: item.y,
        width: (item.width * w.length) / total,
      })
    }
    offset += w.length
  }
  return out
}
