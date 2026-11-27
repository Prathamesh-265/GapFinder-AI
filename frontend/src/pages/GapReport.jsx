import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ArrowDown, ArrowUp, MessageCircle } from 'lucide-react'
import { api } from '../lib/api'
import { useChat } from '../context/ChatContext'
import { usePageIntro } from '../hooks/usePageIntro'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import ScoreRing from '../components/ScoreRing'
import AnimatedNumber from '../components/AnimatedNumber'
import Loader from '../components/Loader'
import Notice from '../components/Notice'
import Reveal from '../components/Reveal'

const barColor = { Weak: 'bg-weak', Medium: 'bg-medium', Strong: 'bg-strong', Untested: 'bg-ink/20' }

function TopicCard({ t, onExplain }) {
  const bar = useRef(null)
  useGSAP(() => {
    gsap.fromTo(bar.current, { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'power3.out', transformOrigin: 'left center' })
  })
  return (
    <article className="card p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="text-xl font-bold">{t.name}</h3>
        <StatusBadge status={t.status} />
      </div>

      <div className="mt-4 flex items-center gap-3">
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink/5">
          <div ref={bar} className={`h-full rounded-full ${barColor[t.status]}`} style={{ width: `${t.accuracy_pct}%` }} />
        </div>
        <span className="w-14 text-right text-sm font-semibold">{t.total ? `${t.accuracy_pct}%` : '-'}</span>
        {t.trend != null && t.trend !== 0 && (
          <span className={`flex items-center text-xs font-semibold ${t.trend > 0 ? 'text-strong' : 'text-weak'}`}>
            {t.trend > 0 ? <ArrowUp size={13} /> : <ArrowDown size={13} />}{Math.abs(t.trend)}
          </span>
        )}
      </div>

      <p className="mt-4 text-[15px] leading-relaxed text-ink/80">{t.reason}</p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-ink/60">
        <span>{t.past_paper_frequency} past-paper question{t.past_paper_frequency === 1 ? '' : 's'} · priority {t.priority_score}</span>
        <button onClick={() => onExplain({ id: t.topic_id, name: t.name })} className="flex items-center gap-1.5 font-semibold text-teal hover:underline">
          <MessageCircle size={15} /> Explain this topic
        </button>
      </div>
    </article>
  )
}

export default function GapReport() {
  const scope = usePageIntro()
  const navigate = useNavigate()
  const { openChat } = useChat()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => { api.get('/gap-report').then(setData).catch((e) => setError(e.message)) }, [])

  if (error) return <Notice>{error}</Notice>
  if (!data) return <Loader messages={['Building your report']} />

  const { summary, topics } = data
  if (topics.length === 0) {
    return (
      <div ref={scope}>
        <PageHeader title="Gap report">Nothing to diagnose yet.</PageHeader>
        <Link to="/upload" data-intro className="btn-primary">Upload your materials</Link>
      </div>
    )
  }
  const weakIds = topics.filter((t) => t.status === 'Weak').map((t) => t.topic_id)
  const counts = [['Weak', summary.weak, 'text-weak'], ['Medium', summary.medium, 'text-medium'], ['Strong', summary.strong, 'text-strong'], ['Untested', summary.untested, 'text-ink/60']]

  return (
    <div ref={scope}>
      <PageHeader title="Gap report">Weakest topics first. Each one comes with the reason we marked it that way.</PageHeader>

      <div data-intro className="card mb-8 flex flex-col items-center gap-6 p-6 md:flex-row md:gap-10 md:p-8">
        <ScoreRing value={summary.overall_pct} label="overall" />
        <div className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-4">
          {counts.map(([label, n, color]) => (
            <div key={label}>
              <AnimatedNumber value={n} className={`font-display text-4xl font-extrabold ${color}`} />
              <p className="text-sm text-ink/60">{label}</p>
            </div>
          ))}
        </div>
        <div className="flex w-full flex-col gap-2 md:w-auto">
          {weakIds.length > 0 && <button className="btn-primary" onClick={() => navigate(`/quiz?topics=${weakIds.join(',')}`)}>Retake weak topics</button>}
          <Link to="/plan" className="btn-ghost">Build revision plan</Link>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {topics.map((t) => <Reveal key={t.topic_id}><TopicCard t={t} onExplain={openChat} /></Reveal>)}
      </div>
    </div>
  )
}
