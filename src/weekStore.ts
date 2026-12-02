import sample from './data/week-sample.json'
import { fetchLatestWeek, uploadWeek } from './supabase'
import type { Week } from './types'

/**
 * 이번 주 시간표.
 * 화면은 이 태블릿에 남겨 둔 것(없으면 예시)으로 바로 띄우고,
 * Supabase에서 선생님이 가장 최근에 올린 시간표를 받아 오면 그것으로 바꾼다.
 */
const KEY = 'current-week'

export function loadWeek(): Week {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Week
  } catch {
    // 읽을 수 없으면 예시를 쓴다.
  }
  return sample as Week
}

function cache(week: Week) {
  try {
    localStorage.setItem(KEY, JSON.stringify(week))
  } catch {
    // 저장 공간을 쓸 수 없으면 화면 안에서만 바뀐다.
  }
}

/** Supabase의 최신 시간표. 아직 올린 것이 없거나 연결이 안 되면 null */
export async function refreshWeek(): Promise<Week | null> {
  try {
    const w = await fetchLatestWeek()
    if (w) cache(w)
    return w
  } catch {
    return null
  }
}

/** 선생님: Supabase에 올리고 이 태블릿에도 남긴다. */
export async function publishWeek(week: Week) {
  await uploadWeek(week)
  cache(week)
}
