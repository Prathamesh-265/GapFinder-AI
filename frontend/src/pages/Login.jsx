import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePageIntro } from '../hooks/usePageIntro'
import { Logo } from '../components/Navbar'
import SplitText from '../components/SplitText'
import Heartbeat from '../components/Heartbeat'
import Notice from '../components/Notice'

export default function Login() {
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const scope = usePageIntro()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: 'student@demo.com', password: 'demo123' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/upload" replace />

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setError(''); setBusy(true)
    try {
      if (mode === 'login') await login(form.email, form.password)
      else await register(form.name, form.email, form.password)
      navigate('/upload', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div ref={scope} className="chart-paper relative flex min-h-screen flex-col overflow-hidden">
      <div className="mx-auto flex w-full max-w-6xl items-center px-4 py-5 md:px-6"><Logo /></div>

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-4 pb-24 md:px-6 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <h1 className="text-5xl font-extrabold leading-[0.98] sm:text-6xl md:text-7xl">
            <SplitText text="You can't ask about" /><br />
            <SplitText text="what you don't" delay={0.25} /> <SplitText text="know you're missing." delay={0.4} />
          </h1>
          <p data-intro className="mt-6 max-w-lg text-lg text-ink/70">
            Upload your syllabus, notes and past papers. GapFinder quizzes you from your own material, shows which topics are weak, and builds a revision plan around them.
          </p>
        </div>

        <form data-intro onSubmit={submit} className="card p-6 md:p-8" aria-label={mode === 'login' ? 'Log in' : 'Create account'}>
          <h2 className="text-2xl font-bold">{mode === 'login' ? 'Log in' : 'Create your account'}</h2>
          <div className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="label" htmlFor="name">Name</label>
                <input id="name" className="input" value={form.name} onChange={set('name')} required maxLength={80} autoComplete="name" />
              </div>
            )}
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" type="email" className="input" value={form.email} onChange={set('email')} required autoComplete="email" />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input id="password" type="password" className="input" value={form.password} onChange={set('password')} required
                minLength={mode === 'register' ? 8 : 1} maxLength={72} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
            </div>
            <Notice>{error}</Notice>
            <button className="btn-primary w-full" disabled={busy}>
              {busy ? 'One moment...' : mode === 'login' ? 'Log in' : 'Create account'}
            </button>
          </div>
          {mode === 'login' && <p className="mt-4 text-sm text-ink/60">Demo login is filled in for you: student@demo.com / demo123</p>}
          <button type="button" className="mt-4 text-sm font-semibold text-teal hover:underline"
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>
            {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Log in'}
          </button>
        </form>
      </div>

      <Heartbeat className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full opacity-80 md:h-40" />
    </div>
  )
}
