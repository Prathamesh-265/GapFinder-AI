import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Clock } from 'lucide-react'
import { api } from '../lib/api'
import { usePageIntro } from '../hooks/usePageIntro'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import Loader from '../components/Loader'
import Notice from '../components/Notice'

gsap.registerPlugin(ScrollTrigger)

function Timeline({ plan }) {
  const ref = useRef(null)
  // the line down the left side draws itself as you scroll through the days
  useGSAP(() => {
    gsap.fromTo('.tl-line', { scaleY: 0 }, {
      scaleY: 1, ease: 'none', transformOrigin: 'top',
      scrollTrigger: { trigger: ref.current, start: 'top 70%', end: 'bottom 70%', scrub: true },
    })
    gsap.utils.toArray('.day-card').forEach((el) => {
      gsap.from(el, { y: 30, opacity: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } })
    })
  }, { scope: ref, dependencies: [plan.generated_at] })

  return (
    <div ref={ref} className="relative mt-8 pl-8 md:pl-12">
      <div className="absolute bottom-0 left-[11px] top-0 w-0.5 bg-line md:left-[19px]" />
      <div className="tl-line absolute bottom-0 left-[11px] top-0 w-0.5 bg-teal md:left-[19px]" />

      {plan.days.map((day) => (
        <section key={day.day} className="day-card relative mb-6">
          <span className="absolute -left-8 top-5 grid h-6 w-6 place-items-center rounded-full border-2 border-teal bg-white text-[11px] font-bold md:-left-12 md:h-10 md:w-10 md:text-sm">{day.day}</span>
          <div className="card p-5 md:p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold">Day {day.day}</h3>
              <span className="flex items-center gap-1.5 text-sm text-ink/60"><Clock size={14} />{day.minutes} min</span>
            </div>
            {day.tasks.length === 0 && <p className="mt-3 text-sm text-ink/60">Rest day. Nothing scheduled.</p>}
            <ul className="mt-4 space-y-4">
              {day.tasks.map((t, i) => (
                <li key={i} className="rounded-xl bg-paper p-4">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-semibold">{t.kind}: {t.topic}</span>
                    {t.status && <StatusBadge status={t.status} />}
                    <span className="ml-auto text-sm text-ink/60">{t.minutes} min</span>
                  </div>
                  {t.focus?.length > 0 && (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink/80">{t.focus.map((f, j) => <li key={j}>{f}</li>)}</ul>
                  )}
                  {t.sources?.length > 0 && (
                    <p className="mt-2 text-xs text-ink/60">Read: {[...new Set(t.sources)].join(' · ')}</p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </div>
  )
}

export default function RevisionPlan() {
  const scope = usePageIntro()
  const [plan, setPlan] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [days, setDays] = useState(5)
  const [hours, setHours] = useState(2)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/plan').then((r) => {
      if (r.plan) { setPlan(r.plan); setDays(r.plan.day_count); setHours(r.plan.hours_per_day) }
    }).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [])

  async function generate(e) {
    e.preventDefault()
    setError(''); setBusy(true)
    try { setPlan((await api.post('/plan', { days: Number(days), hours_per_day: Number(hours) })).plan) }
    catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  if (loading) return <Loader messages={['Loading your plan']} />

  return (
    <div ref={scope}>
      <PageHeader title="Revision plan">
        Weak topics that show up often in exams get the most time. Retake the quiz and the plan updates by itself.
      </PageHeader>

      <form data-intro onSubmit={generate} className="card grid items-end gap-4 p-5 sm:grid-cols-[1fr_1fr_auto] md:p-6">
        <div>
          <label className="label" htmlFor="days">Days until your exam</label>
          <input id="days" type="number" min="1" max="60" className="input" value={days} onChange={(e) => setDays(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="hours">Hours you can study per day</label>
          <input id="hours" type="number" min="0.5" max="16" step="0.5" className="input" value={hours} onChange={(e) => setHours(e.target.value)} required />
        </div>
        <button className="btn-primary" disabled={busy}>{plan ? 'Update plan' : 'Build my plan'}</button>
      </form>

      <div className="mt-4"><Notice>{error}</Notice></div>
      {busy && <Loader messages={['Ranking your topics by priority', 'Fitting them into your days', 'Writing focus tips from your notes']} />}

      {!busy && plan && (
        <>
          <div className="mt-8 max-w-2xl">
            <p className="text-lg">{plan.summary}</p>
            <p className="mt-2 text-sm text-ink/60">
              {Math.round(plan.total_minutes / 6) / 10} hours planned across {plan.day_count} days.
              {plan.mastered?.length > 0 && ` Skipped because you already know them: ${plan.mastered.join(', ')}.`}
            </p>
          </div>
          <Timeline plan={plan} />
        </>
      )}
      {!busy && !plan && (
        <p className="mt-8 text-ink/70">No plan yet. Take the <Link to="/quiz" className="font-semibold text-teal underline">diagnostic quiz</Link> first for the best results, or build one now from your syllabus.</p>
      )}
    </div>
  )
}
