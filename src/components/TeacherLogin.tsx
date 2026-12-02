import { useState, type FormEvent } from 'react'
import { signIn } from '../supabase'

type Props = { onDone: () => void; onCancel: () => void }

/** 선생님 이메일 로그인(Supabase). 한 번 로그인하면 이 기기에서 유지된다. */
export default function TeacherLogin({ onDone, onCancel }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await signIn(email.trim(), password)
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : '로그인하지 못했습니다.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-sm rounded-2xl bg-white p-6 shadow-sm">
      <h1 className="mb-1 text-xl font-bold">선생님 로그인</h1>
      <p className="mb-4 text-sm text-slate-500">
        반 전체 기록은 로그인한 선생님만 볼 수 있습니다. 한 번 로그인하면 이 기기에서 유지됩니다.
      </p>
      <label htmlFor="t-email" className="mb-1 block font-semibold">
        이메일
      </label>
      <input
        id="t-email"
        type="email"
        autoComplete="username"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="focus:border-brand mb-3 w-full rounded-xl border-2 border-slate-200 p-3 focus:outline-none"
      />
      <label htmlFor="t-password" className="mb-1 block font-semibold">
        비밀번호
      </label>
      <input
        id="t-password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="focus:border-brand mb-3 w-full rounded-xl border-2 border-slate-200 p-3 focus:outline-none"
      />
      {error && <p className="text-score-red mb-3 text-sm">{error}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl bg-slate-100 py-3 font-semibold"
        >
          학생 화면으로
        </button>
        <button
          type="submit"
          disabled={busy}
          className="bg-brand rounded-xl py-3 font-semibold text-white disabled:bg-slate-300"
        >
          {busy ? '확인 중…' : '로그인'}
        </button>
      </div>
    </form>
  )
}
