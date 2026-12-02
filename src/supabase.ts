import type { Answer, Lesson, Week } from './types'

/**
 * Supabase 연결. 추가 설치 없이 fetch로 직접 부른다.
 * 아래 두 값은 원래 브라우저에 공개되도록 만든 값이다(Publishable key).
 * Secret key와 선생님 비밀번호는 절대 여기에 적지 않는다.
 */
const SUPABASE_URL = 'https://ufeunpizvjzynmijpnne.supabase.co'
const PUBLISHABLE_KEY = 'sb_publishable_-mDgjupG3gc4oATWya-IOQ_4HuV0T7v'

const SESSION_KEY = 'teacher-session'

type Session = { accessToken: string; refreshToken: string; expiresAt: number; email: string }

async function request(path: string, init: RequestInit & { token?: string } = {}) {
  const headers = new Headers(init.headers)
  headers.set('apikey', PUBLISHABLE_KEY)
  if (init.token) headers.set('Authorization', `Bearer ${init.token}`)
  if (init.body) headers.set('Content-Type', 'application/json')
  const res = await fetch(`${SUPABASE_URL}${path}`, { ...init, headers })
  if (!res.ok) {
    let detail = ''
    try {
      const j = await res.json()
      detail = j.msg || j.message || j.error_description || j.error || ''
    } catch {
      // 본문이 없으면 상태 번호만 쓴다.
    }
    throw new Error(`${res.status} ${detail}`.trim())
  }
  return res
}

/* ---------------- 학생 기록 ---------------- */

/** 학생 기록 한 개를 저장(같은 학생·같은 시간이면 덮어쓰기). */
export async function saveAnswerRemote(a: Answer) {
  await request('/rest/v1/rpc/save_answer', {
    method: 'POST',
    body: JSON.stringify({
      p_student_number: a.studentNumber,
      p_lesson_id: a.lessonId,
      p_week_title: a.weekTitle,
      p_day: a.day,
      p_period: a.period,
      p_subject: a.subject,
      p_unit: a.unit ?? '',
      p_lesson: a.lesson ?? '',
      p_content: a.content,
      p_score: a.score,
      p_question: a.question,
    }),
  })
}

type AnswerRow = {
  student_number: number
  lesson_id: string
  week_title: string
  day: string
  period: number
  subject: string
  unit: string | null
  lesson: string | null
  content: string
  score: number
  question: string
  saved_at: string
}

/**
 * 선생님: 반 전체 기록을 가져온다(1000개씩 나눠 받기).
 * weekTitle을 주면 그 주 기록만, 주지 않으면 1년치 전부.
 */
export async function fetchAnswers(weekTitle?: string): Promise<Answer[]> {
  const token = await getAccessToken()
  if (!token) throw new Error('로그인이 필요합니다.')
  const out: Answer[] = []
  const size = 1000
  const filter = weekTitle ? `&week_title=eq.${encodeURIComponent(weekTitle)}` : ''
  for (let from = 0; ; from += size) {
    const res = await request(`/rest/v1/answers?select=*&order=saved_at.asc${filter}`, {
      token,
      headers: { Range: `${from}-${from + size - 1}` },
    })
    const rows = (await res.json()) as AnswerRow[]
    for (const r of rows) {
      out.push({
        studentNumber: r.student_number,
        lessonId: r.lesson_id,
        weekTitle: r.week_title,
        day: r.day,
        period: r.period,
        subject: r.subject,
        unit: r.unit ?? '',
        lesson: r.lesson ?? '',
        content: r.content,
        score: r.score,
        question: r.question,
        savedAt: r.saved_at,
      })
    }
    if (rows.length < size) break
  }
  return out
}

/* ---------------- 이번 주 시간표 ---------------- */

/** 가장 최근에 올린 시간표. 없으면 null */
export async function fetchLatestWeek(): Promise<Week | null> {
  const res = await request('/rest/v1/weeks?select=title,lessons&order=id.desc&limit=1')
  const rows = (await res.json()) as { title: string; lessons: Lesson[] }[]
  if (!rows[0]) return null
  return { title: rows[0].title, start: '', end: '', lessons: rows[0].lessons }
}

/** 지금까지 올린 주간학습안내 이름(최근 것부터, 같은 이름은 한 번만) */
export async function fetchWeekTitles(): Promise<string[]> {
  const res = await request('/rest/v1/weeks?select=title&order=id.desc')
  const rows = (await res.json()) as { title: string }[]
  return [...new Set(rows.map((r) => r.title))]
}

/** 선생님: 새 시간표 올리기 */
export async function uploadWeek(week: Week) {
  const token = await getAccessToken()
  if (!token) throw new Error('로그인이 필요합니다.')
  await request('/rest/v1/weeks', {
    method: 'POST',
    token,
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ title: week.title, lessons: week.lessons }),
  })
}

/* ---------------- 선생님 로그인 ---------------- */

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

function writeSession(s: Session | null) {
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s))
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    // 저장할 수 없으면 이번 화면에서만 로그인 상태가 유지된다.
  }
}

type TokenResponse = {
  access_token: string
  refresh_token: string
  expires_in: number
  user: { email: string }
}

function toSession(t: TokenResponse): Session {
  return {
    accessToken: t.access_token,
    refreshToken: t.refresh_token,
    expiresAt: Date.now() + t.expires_in * 1000,
    email: t.user.email,
  }
}

export async function signIn(email: string, password: string) {
  try {
    const res = await request('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    const s = toSession((await res.json()) as TokenResponse)
    writeSession(s)
    return s
  } catch (e) {
    if (e instanceof Error && e.message.startsWith('400')) {
      throw new Error('이메일이나 비밀번호가 맞지 않습니다.')
    }
    throw e
  }
}

export function signOut() {
  writeSession(null)
}

export function currentTeacherEmail() {
  return readSession()?.email ?? null
}

/** 로그인 토큰. 만료가 가까우면 새로 받는다. 로그인하지 않았으면 null */
export async function getAccessToken(): Promise<string | null> {
  const s = readSession()
  if (!s) return null
  if (s.expiresAt - Date.now() > 60_000) return s.accessToken
  try {
    const res = await request('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: s.refreshToken }),
    })
    const next = toSession((await res.json()) as TokenResponse)
    writeSession(next)
    return next.accessToken
  } catch {
    writeSession(null)
    return null
  }
}
