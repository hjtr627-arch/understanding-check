import { useState } from 'react'
import type { Lesson, Week } from '../types'

type Props = {
  current: Week
  onSave: (week: Week) => Promise<void>
  onClose: () => void
}

/** 교사: 주간학습안내 PDF를 올리고, 읽은 내용을 확인·수정한 뒤 저장한다. */
export default function TeacherUpload({ current, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<Week | null>(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleFile(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setStatus('')
    try {
      // PDF 읽기 도구는 이 화면에서만 필요하므로 그때 불러온다.
      const { readTimetablePdf } = await import('../pdf/readPdf')
      const parsed = await readTimetablePdf(file)
      if (parsed.lessons.length === 0) {
        setStatus('시간표 칸을 찾지 못했습니다. 우리 학교 주간학습안내 양식인지 확인해 주세요.')
        setDraft(null)
      } else {
        setDraft({ title: parsed.title, start: '', end: '', lessons: parsed.lessons })
        setStatus(
          `${parsed.lessons.length}칸을 읽었습니다. 틀린 글자가 있으면 고친 뒤 저장해 주세요.`,
        )
      }
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'PDF를 읽지 못했습니다.')
      setDraft(null)
    } finally {
      setBusy(false)
    }
  }

  function edit(
    id: string,
    field: keyof Pick<Lesson, 'subject' | 'unit' | 'content'>,
    value: string,
  ) {
    setDraft((d) =>
      d ? { ...d, lessons: d.lessons.map((l) => (l.id === id ? { ...l, [field]: value } : l)) } : d,
    )
  }

  return (
    <section className="mx-auto max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">주간학습안내 올리기</h1>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full bg-white px-4 py-1 font-semibold shadow-sm"
        >
          대시보드로
        </button>
      </div>

      <p className="mb-4 text-slate-600">
        지금 학생 화면의 시간표: <strong>{current.title}</strong>
      </p>
      <p className="mb-4 text-sm text-slate-500">
        새 주간학습안내를 올리면 학생 화면이 그 주로 바뀝니다. 지난주 기록은 그대로 남고, 대시보드의
        「볼 기간」에서 주별로 또는 1년 전체로 볼 수 있습니다.
      </p>

      <label className="hover:border-brand mb-4 block cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 bg-white p-6 text-center">
        <span className="text-lg font-semibold">{busy ? '읽는 중입니다…' : 'PDF 파일 고르기'}</span>
        <span className="block text-sm text-slate-500">
          한글에서 PDF로 저장한 주간학습안내(시간표형)
        </span>
        <input
          type="file"
          accept="application/pdf"
          className="sr-only"
          disabled={busy}
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </label>

      {status && (
        <p role="status" className="mb-4 rounded-xl bg-slate-100 p-3">
          {status}
        </p>
      )}

      {draft && (
        <>
          <div className="mb-3 flex items-center gap-2">
            <label htmlFor="week-title" className="font-semibold">
              주 이름
            </label>
            <input
              id="week-title"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="rounded-lg border border-slate-300 px-2 py-1"
            />
          </div>
          <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="p-2">요일</th>
                  <th className="p-2">교시</th>
                  <th className="p-2">과목</th>
                  <th className="p-2">단원</th>
                  <th className="p-2">차시</th>
                  <th className="p-2">학습 내용</th>
                </tr>
              </thead>
              <tbody>
                {draft.lessons.map((l) => (
                  <tr key={l.id} className="border-t border-slate-100 align-top">
                    <td className="p-2 whitespace-nowrap">
                      {l.day} {l.date}
                    </td>
                    <td className="p-2">{l.period}</td>
                    <td className="p-2">
                      <input
                        aria-label={`${l.day} ${l.period}교시 과목`}
                        value={l.subject}
                        onChange={(e) => edit(l.id, 'subject', e.target.value)}
                        className="w-24 rounded border border-slate-200 px-1"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        aria-label={`${l.day} ${l.period}교시 단원`}
                        value={l.unit}
                        onChange={(e) => edit(l.id, 'unit', e.target.value)}
                        className="w-44 rounded border border-slate-200 px-1"
                      />
                    </td>
                    <td className="p-2">{l.lesson}</td>
                    <td className="p-2">
                      <textarea
                        aria-label={`${l.day} ${l.period}교시 학습 내용`}
                        value={l.content}
                        rows={2}
                        onChange={(e) => edit(l.id, 'content', e.target.value)}
                        className="w-72 rounded border border-slate-200 px-1"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={() => {
              setBusy(true)
              onSave(draft)
                .then(() => {
                  setStatus(
                    `「${draft.title}」 시간표를 올렸습니다. 학생 태블릿에서 새로 고치면 나옵니다.`,
                  )
                  setDraft(null)
                })
                .catch((e: unknown) =>
                  setStatus(
                    `올리지 못했습니다. 인터넷 연결과 로그인을 확인해 주세요. (${e instanceof Error ? e.message : ''})`,
                  ),
                )
                .finally(() => setBusy(false))
            }}
            disabled={busy}
            className="bg-brand mt-4 w-full rounded-2xl py-4 text-xl font-bold text-white disabled:bg-slate-300"
          >
            {busy ? '올리는 중…' : '이번 주 시간표로 올리기'}
          </button>
        </>
      )}
    </section>
  )
}
