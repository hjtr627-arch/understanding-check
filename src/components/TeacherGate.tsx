import { useState, type FormEvent } from 'react'

/**
 * 교사 화면 들어가기 전 비밀번호(0000).
 * 학생이 실수로 들어가지 않게 막는 문일 뿐, 보안 장치는 아니다.
 * (브라우저로 가는 코드는 누구나 볼 수 있다. 결과 보기는 Supabase 로그인으로 지킨다.)
 */
const TEACHER_CODE = '0000'

type Props = { onPass: () => void; onCancel: () => void }

export default function TeacherGate({ onPass, onCancel }: Props) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    if (code === TEACHER_CODE) onPass()
    else {
      setError('비밀번호가 맞지 않습니다. 다시 입력해 주세요.')
      setCode('')
    }
  }

  return (
    <div className="fixed inset-0 z-10 grid place-items-center bg-slate-900/40 p-4">
      <form onSubmit={submit} className="w-full max-w-xs rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="mb-4 text-xl font-bold">교사 화면</h2>
        <label htmlFor="teacher-code" className="mb-2 block text-slate-600">
          비밀번호를 입력해 주세요.
        </label>
        <input
          id="teacher-code"
          type="password"
          inputMode="numeric"
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="focus:border-brand mb-2 w-full rounded-xl border-2 border-slate-200 p-3 text-center text-2xl tracking-widest focus:outline-none"
        />
        {error && <p className="text-score-red mb-2 text-sm">{error}</p>}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl bg-slate-100 py-3 font-semibold"
          >
            취소
          </button>
          <button type="submit" className="bg-brand rounded-xl py-3 font-semibold text-white">
            확인
          </button>
        </div>
      </form>
    </div>
  )
}
