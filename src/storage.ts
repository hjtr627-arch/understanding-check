import { saveAnswerRemote } from './supabase'
import type { Answer } from './types'

/**
 * 학생 기록 저장.
 * - 이 태블릿(localStorage): 「내 기록」 화면이 읽는다.
 * - Supabase: 선생님 대시보드가 반 전체를 모아 본다.
 * 인터넷이 끊겨 Supabase 저장에 실패하면 「보낼 목록」에 넣어 두고 다음에 다시 보낸다.
 */
const KEY = 'understanding-answers'
const PENDING_KEY = 'pending-answers'

function read(key: string): Answer[] {
  try {
    const raw = localStorage.getItem(key)
    // 예전 시험판 기록(주 이름이 없는 것)은 빼고 읽는다.
    return raw ? (JSON.parse(raw) as Answer[]).filter((a) => a.weekTitle) : []
  } catch {
    return []
  }
}

function write(key: string, list: Answer[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list))
  } catch {
    // 저장 공간을 쓸 수 없는 브라우저에서는 화면 안에서만 유지한다.
  }
}

const same = (a: Answer, b: Answer) =>
  a.studentNumber === b.studentNumber && a.lessonId === b.lessonId

export function loadAnswers(): Answer[] {
  return read(KEY)
}

/** 이 태블릿에 저장하고, 새 목록을 돌려준다. */
export function saveAnswer(answer: Answer): Answer[] {
  const next = [...read(KEY).filter((a) => !same(a, answer)), answer]
  write(KEY, next)
  return next
}

/** Supabase로 보낸다. 실패하면 보낼 목록에 남긴다. 성공하면 true */
export async function sendAnswer(answer: Answer): Promise<boolean> {
  try {
    await saveAnswerRemote(answer)
    write(
      PENDING_KEY,
      read(PENDING_KEY).filter((a) => !same(a, answer)),
    )
    return true
  } catch {
    write(PENDING_KEY, [...read(PENDING_KEY).filter((a) => !same(a, answer)), answer])
    return false
  }
}

/** 보내지 못한 기록을 다시 보낸다. 남은 개수를 돌려준다. */
export async function flushPending(): Promise<number> {
  const pending = read(PENDING_KEY)
  for (const a of pending) await sendAnswer(a)
  return read(PENDING_KEY).length
}

export function pendingCount() {
  return read(PENDING_KEY).length
}
