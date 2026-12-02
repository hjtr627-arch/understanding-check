import { NEEDS_HELP_MAX } from './config'
import type { Answer } from './types'

export const average = (scores: number[]) =>
  scores.length ? scores.reduce((s, v) => s + v, 0) / scores.length : 0

/** 같은 날(이 기기 시각 기준)인지 */
export function isSameDay(iso: string, day: Date) {
  const d = new Date(iso)
  return (
    d.getFullYear() === day.getFullYear() &&
    d.getMonth() === day.getMonth() &&
    d.getDate() === day.getDate()
  )
}

export const unitName = (a: Answer) => a.unit?.trim() || `${a.subject} (단원 없음)`

/** 단원 이름 앞 번호(「5. 들이와 무게」→5)로 정렬한다. */
export function unitOrder(name: string) {
  const m = name.match(/^(\d+)/)
  return m ? Number(m[1]) : 999
}

const lessonNo = (l?: string) => (l ? Number(l.split('/')[0]) || 999 : 999)

export type UnitSummary = {
  unit: string
  answers: Answer[]
  students: number[]
  avg: number
  needsHelp: number[]
  lessons: { key: string; label: string; answers: Answer[] }[]
}

/** 한 과목의 기록을 단원별로 묶는다. */
export function summarizeUnits(answers: Answer[]): UnitSummary[] {
  const byUnit = new Map<string, Answer[]>()
  for (const a of answers) byUnit.set(unitName(a), [...(byUnit.get(unitName(a)) ?? []), a])

  return [...byUnit]
    .map(([unit, list]) => {
      const perStudent = new Map<number, number[]>()
      for (const a of list)
        perStudent.set(a.studentNumber, [...(perStudent.get(a.studentNumber) ?? []), a.score])

      const byLesson = new Map<string, Answer[]>()
      for (const a of list) byLesson.set(a.lessonId, [...(byLesson.get(a.lessonId) ?? []), a])
      const lessons = [...byLesson]
        .map(([key, la]) => {
          const f = la[0]
          const label = `${f.lesson ? `${f.lesson}차시 · ` : ''}${f.day}요일 ${f.period}교시 · ${f.content}`
          return { key, label, answers: la, at: la.map((x) => x.savedAt).sort()[0] }
        })
        // 차시 번호(10/11 → 10) 순서, 차시가 없으면 기록 시각 순서
        .sort(
          (x, y) =>
            lessonNo(x.answers[0].lesson) - lessonNo(y.answers[0].lesson) ||
            x.at.localeCompare(y.at),
        )

      return {
        unit,
        answers: list,
        students: [...perStudent.keys()].sort((x, y) => x - y),
        avg: average(list.map((a) => a.score)),
        needsHelp: [...perStudent]
          .filter(([, s]) => average(s) <= NEEDS_HELP_MAX)
          .map(([n]) => n)
          .sort((x, y) => x - y),
        lessons,
      }
    })
    .sort((x, y) => unitOrder(x.unit) - unitOrder(y.unit) || x.unit.localeCompare(y.unit))
}

export type StudentSummary = {
  number: number
  count: number
  avg: number
  hard: number
  questions: number
  last: string
  answers: Answer[]
}

export function summarizeStudents(answers: Answer[], classSize: number): StudentSummary[] {
  return Array.from({ length: classSize }, (_, i) => {
    const number = i + 1
    const mine = answers
      .filter((a) => a.studentNumber === number)
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
    return {
      number,
      count: mine.length,
      avg: average(mine.map((a) => a.score)),
      hard: mine.filter((a) => a.score <= NEEDS_HELP_MAX).length,
      questions: mine.filter((a) => a.question).length,
      last: mine[0]?.savedAt ?? '',
      answers: mine,
    }
  })
}
