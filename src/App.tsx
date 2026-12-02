import { useEffect, useMemo, useState } from 'react'
import LessonPicker from './components/LessonPicker'
import MyRecords from './components/MyRecords'
import NumberPicker from './components/NumberPicker'
import TeacherDashboard from './components/TeacherDashboard'
import TeacherGate from './components/TeacherGate'
import TeacherLogin from './components/TeacherLogin'
import TeacherUpload from './components/TeacherUpload'
import UnderstandingForm from './components/UnderstandingForm'
import { CLASS_SIZE } from './config'
import { flushPending, loadAnswers, pendingCount, saveAnswer, sendAnswer } from './storage'
import { currentTeacherEmail } from './supabase'
import type { Answer, Lesson, Week } from './types'
import { loadWeek, publishWeek, refreshWeek } from './weekStore'

const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토']

type View = 'lessons' | 'form' | 'records'

/** 이번 주 요일 목록(월~금)과 날짜 */
function weekDays(lessons: Lesson[]) {
  const seen = new Map<string, string>()
  for (const l of lessons) if (!seen.has(l.day)) seen.set(l.day, l.date)
  return ['월', '화', '수', '목', '금']
    .filter((d) => seen.has(d))
    .map((day) => ({ day, date: seen.get(day) ?? '' }))
}

const lessonKey = (week: Week, l: Lesson) => `${week.title}/${l.id}`

export default function App() {
  const [week, setWeek] = useState<Week>(loadWeek)
  const days = useMemo(() => weekDays(week.lessons), [week])
  const [today] = useState(() => DAY_NAMES[new Date().getDay()])

  const [studentNumber, setStudentNumber] = useState<number | null>(null)
  const [view, setView] = useState<View>('lessons')
  const [selectedDay, setSelectedDay] = useState(today)
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [answers, setAnswers] = useState<Answer[]>(loadAnswers)
  const [message, setMessage] = useState('')
  const [gateOpen, setGateOpen] = useState(false)
  const [teacherView, setTeacherView] = useState<'login' | 'dashboard' | 'upload' | null>(null)
  const [pending, setPending] = useState(pendingCount)

  // 처음 열 때: 선생님이 올린 최신 시간표를 받고, 보내지 못한 기록을 다시 보낸다.
  useEffect(() => {
    void refreshWeek().then((w) => w && setWeek(w))
    void flushPending().then(setPending)
  }, [])

  const dayShown = days.some((d) => d.day === selectedDay) ? selectedDay : (days[0]?.day ?? '월')

  const answeredIds = useMemo(() => {
    const ids = new Set<string>()
    for (const a of answers) if (a.studentNumber === studentNumber) ids.add(a.lessonId)
    // LessonPicker는 칸 id로 표시하므로 이번 주 것만 칸 id로 바꿔 넘긴다.
    return new Set(week.lessons.filter((l) => ids.has(lessonKey(week, l))).map((l) => l.id))
  }, [answers, studentNumber, week])

  function handleSave(score: number, question: string) {
    if (studentNumber === null || lesson === null) return
    const answer: Answer = {
      studentNumber,
      lessonId: lessonKey(week, lesson),
      weekTitle: week.title,
      day: lesson.day,
      period: lesson.period,
      subject: lesson.subject,
      unit: lesson.unit,
      lesson: lesson.lesson,
      content: lesson.content,
      score,
      question,
      savedAt: new Date().toISOString(),
    }
    setAnswers(saveAnswer(answer))
    const label = `${lesson.period}교시 ${lesson.subject}`
    setMessage(`${label} 기록을 저장했습니다.`)
    // 선생님께 보내기. 실패하면 이 태블릿에 남겨 두고 다음에 다시 보낸다.
    void sendAnswer(answer)
      .then(async (ok) => {
        if (ok) return flushPending()
        setMessage(`${label} 기록을 이 태블릿에 저장했습니다. 인터넷이 연결되면 선생님께 보냅니다.`)
        return pendingCount()
      })
      .then(setPending)
  }

  const existing =
    studentNumber !== null && lesson
      ? answers.find(
          (a) => a.studentNumber === studentNumber && a.lessonId === lessonKey(week, lesson),
        )
      : undefined

  function leave() {
    setStudentNumber(null)
    setLesson(null)
    setView('lessons')
    setMessage('')
  }

  if (teacherView) {
    return (
      <main className="min-h-screen bg-slate-50 p-4 text-slate-900 sm:p-8">
        {teacherView === 'login' ? (
          <TeacherLogin
            onDone={() => setTeacherView('dashboard')}
            onCancel={() => setTeacherView(null)}
          />
        ) : teacherView === 'dashboard' ? (
          <TeacherDashboard
            week={week}
            onUpload={() => setTeacherView('upload')}
            onClose={() => setTeacherView(null)}
            onSignOut={() => setTeacherView('login')}
          />
        ) : (
          <TeacherUpload
            current={week}
            onSave={async (w) => {
              await publishWeek(w)
              setWeek(w)
            }}
            onClose={() => setTeacherView('dashboard')}
          />
        )}
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-900 sm:p-8">
      <header className="mx-auto mb-6 flex max-w-2xl items-center justify-between gap-2">
        <p className="font-semibold text-slate-600">{week.title} 이해도 체크</p>
        {studentNumber === null ? (
          <button
            type="button"
            onClick={() => setGateOpen(true)}
            className="rounded-full bg-white px-4 py-1 text-sm font-semibold text-slate-600 shadow-sm"
          >
            교사
          </button>
        ) : (
          <div className="flex gap-2">
            {view !== 'records' && (
              <button
                type="button"
                onClick={() => {
                  setLesson(null)
                  setMessage('')
                  setView('records')
                }}
                className="bg-brand rounded-full px-4 py-1 font-semibold text-white shadow-sm"
              >
                내 기록
              </button>
            )}
            <button
              type="button"
              onClick={leave}
              className="rounded-full bg-white px-4 py-1 font-semibold shadow-sm"
            >
              {studentNumber}번 · 나가기
            </button>
          </div>
        )}
      </header>

      {message && studentNumber !== null && view === 'lessons' && (
        <p
          role="status"
          className="bg-score-green/15 text-score-green mx-auto mb-4 max-w-2xl rounded-2xl p-3 font-semibold"
        >
          {message}
        </p>
      )}

      {studentNumber === null ? (
        <NumberPicker count={CLASS_SIZE} onPick={setStudentNumber} />
      ) : view === 'records' ? (
        <MyRecords
          studentNumber={studentNumber}
          weekTitle={week.title}
          answers={answers}
          onBack={() => setView('lessons')}
        />
      ) : view === 'form' && lesson ? (
        <UnderstandingForm
          key={lesson.id}
          lesson={lesson}
          initial={existing && { score: existing.score, question: existing.question }}
          onSave={handleSave}
          onDone={() => {
            setLesson(null)
            setView('lessons')
          }}
        />
      ) : (
        <LessonPicker
          days={days}
          selectedDay={dayShown}
          onSelectDay={setSelectedDay}
          lessons={week.lessons}
          answeredIds={answeredIds}
          onPick={(l) => {
            setMessage('')
            setLesson(l)
            setView('form')
          }}
        />
      )}

      {gateOpen && (
        <TeacherGate
          onPass={() => {
            setGateOpen(false)
            setTeacherView(currentTeacherEmail() ? 'dashboard' : 'login')
          }}
          onCancel={() => setGateOpen(false)}
        />
      )}

      {pending > 0 && (
        <p className="bg-score-yellow/15 mx-auto mt-10 max-w-2xl rounded-xl p-3 text-center text-sm text-amber-800">
          선생님께 아직 보내지 못한 기록이 {pending}개 있습니다. 인터넷이 연결되면 다음에 저장할 때
          함께 보냅니다.
        </p>
      )}
    </main>
  )
}
