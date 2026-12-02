/** 주간학습안내의 한 칸(요일·교시 하나) */
export type Lesson = {
  id: string
  day: string
  date: string
  period: number
  subject: string
  unit: string
  lesson: string
  content: string
  pages: string
}

export type Week = {
  title: string
  start: string
  end: string
  lessons: Lesson[]
}

/** 학생 한 명이 차시 하나에 남긴 기록 */
export type Answer = {
  studentNumber: number
  /** 「주 이름/요일-교시」. 주가 바뀌어도 겹치지 않게 주 이름을 붙인다. */
  lessonId: string
  weekTitle: string
  day: string
  period: number
  subject: string
  /** 단원 이름. 단원이 없는 시간(도서관 수업 등)은 빈 글자 */
  unit?: string
  /** 차시 (예: 10/11) */
  lesson?: string
  content: string
  score: number
  question: string
  savedAt: string
}
