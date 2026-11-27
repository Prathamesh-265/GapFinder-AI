import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../lib/api'
import { usePageIntro } from '../hooks/usePageIntro'
import PageHeader from '../components/PageHeader'
import AnimatedNumber from '../components/AnimatedNumber'
import Loader from '../components/Loader'
import Notice from '../components/Notice'
import Reveal from '../components/Reveal'

const PALETTE = ['#D9363E', '#B7790C', '#238C5C', '#3B6FD4', '#8A4FD1', '#D1478F', '#0891B2', '#65705D']

export default function Dashboard() {
  const scope = usePageIntro()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [shown, setShown] = useState([])

  useEffect(() => {
    api.get('/progress').then((d) => { setData(d); setShown(d.topic_names.slice(0, 3)) }).catch((e) => setError(e.message))
  }, [])

  const chartData = useMemo(() => (data?.attempts || []).map((a) => ({ name: `Attempt ${a.attempt_no}`, Overall: a.score_pct, ...a.topics })), [data])

  if (error) return <Notice>{error}</Notice>
  if (!data) return <Loader messages={['Loading your progress']} />

  const { stats, attempts, topic_names: names } = data
  const toggle = (n) => setShown((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]))
  const tiles = [
    ['Quizzes taken', stats.attempts, ''],
    ['Latest score', stats.latest, '%'],
    ['Change since first', stats.improvement, ' pts'],
    ['Weak topics left', stats.weak, ''],
  ]

  return (
    <div ref={scope}>
      <PageHeader title="Progress">How your scores moved from one attempt to the next.</PageHeader>

      <div data-intro className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map(([label, value, suffix]) => (
          <div key={label} className="card p-5">
            {value == null ? <span className="font-display text-4xl font-extrabold text-ink/30">-</span>
              : <AnimatedNumber value={value} suffix={suffix} decimals={Number.isInteger(value) ? 0 : 1} className="font-display text-4xl font-extrabold" />}
            <p className="mt-1 text-sm text-ink/60">{label}</p>
          </div>
        ))}
      </div>

      {attempts.length === 0 ? (
        <div data-intro className="card mt-8 p-8">
          <p className="text-lg">No completed quizzes yet. Your chart starts after the first one.</p>
          <Link to="/quiz" className="btn-primary mt-4">Take the quiz</Link>
        </div>
      ) : (
        <Reveal className="card mt-8 p-5 md:p-8">
          <h2 className="text-2xl font-bold">Score by attempt</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {names.map((n, i) => (
              <button key={n} onClick={() => toggle(n)} aria-pressed={shown.includes(n)}
                className={`rounded-full border-2 px-3 py-1 text-xs font-semibold transition-colors ${shown.includes(n) ? 'text-white' : 'border-line text-ink/60'}`}
                style={shown.includes(n) ? { background: PALETTE[i % PALETTE.length], borderColor: PALETTE[i % PALETTE.length] } : {}}>
                {n}
              </button>
            ))}
          </div>
          <div className="mt-6 h-72 md:h-96" role="img" aria-label="Line chart of quiz scores per attempt">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="#D6E0DC" strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} unit="%" />
                <Tooltip formatter={(v) => `${v}%`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="Overall" stroke="#0B1B24" strokeWidth={3.5} dot={{ r: 5 }} animationDuration={1400} />
                {names.map((n, i) => shown.includes(n) && (
                  <Line key={n} type="monotone" dataKey={n} stroke={PALETTE[i % PALETTE.length]} strokeWidth={2} dot={{ r: 3 }} connectNulls animationDuration={1400} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Reveal>
      )}
    </div>
  )
}
