import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { BookOpen, Check, X } from 'lucide-react'
import { api } from '../lib/api'
import { usePageIntro } from '../hooks/usePageIntro'
import PageHeader from '../components/PageHeader'
import Loader from '../components/Loader'
import Notice from '../components/Notice'
import ScoreRing from '../components/ScoreRing'
import Reveal from '../components/Reveal'

function SourceBadge({ q }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-3 py-1 text-xs font-semibold text-teal">
      <BookOpen size={13} /> {q.citation}{q.section ? ` - ${q.section}` : ''}
    </span>
  )
}

function Review({ result, plan }) {
  const quiz = result.quiz
  return (
    <div>
      <div data-intro className="card flex flex-col items-center gap-6 p-6 md:flex-row md:p-8">
        <ScoreRing value={quiz.score_pct} label="your score" />
        <div className="text-center md:text-left">
          <h2 className="text-3xl font-bold">Attempt {quiz.attempt_no} done</h2>
          <p className="mt-2 text-ink/70">
            {quiz.questions.filter((q) => q.is_correct).length} of {quiz.questions.length} correct.
            {plan && ' Your revision plan was updated to match.'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3 md:justify-start">
            <Link to="/gap-report" className="btn-primary">See your gap report</Link>
            <Link to="/plan" className="btn-ghost">Revision plan</Link>
          </div>
        </div>
      </div>

      <div className="mt-8 space-y-4">
        {quiz.questions.map((q, i) => (
          <Reveal key={q.id}>
            <article className={`card border-l-4 p-5 md:p-6 ${q.is_correct ? 'border-l-strong' : 'border-l-weak'}`}>
              <div className="flex flex-wrap items-center gap-3">
                <span className={`grid h-7 w-7 place-items-center rounded-full text-white ${q.is_correct ? 'bg-strong' : 'bg-weak'}`}>
                  {q.is_correct ? <Check size={16} /> : <X size={16} />}
                </span>
                <span className="text-sm font-semibold text-ink/60">{q.topic}</span>
                <SourceBadge q={q} />
              </div>
              <h3 className="mt-3 text-lg font-bold leading-snug">{i + 1}. {q.question}</h3>
              <dl className="mt-3 space-y-2 text-sm">
                <div><dt className="inline font-semibold">You answered: </dt>
                  <dd className="inline">{q.type === 'mcq' ? (q.options[Number(q.user_answer)] ?? 'No answer') : (q.user_answer || 'No answer')}</dd></div>
                {!q.is_correct && <div><dt className="inline font-semibold">Correct answer: </dt><dd className="inline">{q.correct_answer}</dd></div>}
                <div className="rounded-xl bg-paper p-3 leading-relaxed">{q.feedback || q.explanation}</div>
              </dl>
            </article>
          </Reveal>
        ))}
      </div>
    </div>
  )
}

function Question({ q, index, total, value, onChange }) {
  const ref = useRef(null)
  // the card slides in whenever the student moves to a different question
  useGSAP(() => {
    gsap.fromTo(ref.current, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, ease: 'power3.out' })
  }, { dependencies: [q.id] })

  return (
    <div ref={ref} className="card p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold text-ink/60">{q.topic} · question {index + 1} of {total}</span>
        <SourceBadge q={q} />
      </div>
      <h2 className="mt-5 text-2xl font-bold leading-snug md:text-3xl">{q.question}</h2>

      {q.type === 'mcq' ? (
        <div className="mt-6 grid gap-3" role="radiogroup" aria-label="Answer options">
          {q.options.map((opt, i) => {
            const picked = value === String(i)
            return (
              <button key={i} role="radio" aria-checked={picked} onClick={() => onChange(String(i))}
                className={`rounded-xl border-2 px-4 py-3.5 text-left text-[15px] transition-colors ${picked ? 'border-teal bg-teal-soft font-medium' : 'border-line hover:border-ink/40'}`}>
                {opt}
              </button>
            )
          })}
        </div>
      ) : (
        <textarea className="input mt-6 min-h-[130px]" value={value || ''} maxLength={2000}
          onChange={(e) => onChange(e.target.value)} placeholder="Write your answer in a sentence or two" aria-label="Your answer" />
      )}
    </div>
  )
}

export default function Quiz() {
  const scope = usePageIntro()
  const [params] = useSearchParams()
  const [phase, setPhase] = useState('loading')       // loading | setup | generating | taking | submitting | results
  const [topics, setTopics] = useState([])
  const [selected, setSelected] = useState([])
  const [quiz, setQuiz] = useState(null)
  const [answers, setAnswers] = useState({})
  const [index, setIndex] = useState(0)
  const [result, setResult] = useState(null)
  const [skipped, setSkipped] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    (async () => {
      try {
        const [t, active] = await Promise.all([api.get('/topics'), api.get('/quizzes/active')])
        setTopics(t.topics)
        const fromUrl = (params.get('topics') || '').split(',').map(Number).filter(Boolean)
        setSelected(fromUrl.length ? fromUrl : t.topics.map((x) => x.id))
        if (active.quiz) { setQuiz(active.quiz); setPhase('taking') } else setPhase('setup')
      } catch (err) { setError(err.message); setPhase('setup') }
    })()
  }, [params])

  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  async function generate() {
    setError(''); setPhase('generating')
    try {
      const res = await api.post('/quizzes', { topic_ids: selected })
      setQuiz(res.quiz); setSkipped(res.skipped_topics); setAnswers({}); setIndex(0); setPhase('taking')
    } catch (err) { setError(err.message); setPhase('setup') }
  }

  async function submit() {
    const unanswered = quiz.questions.length - Object.values(answers).filter((a) => a?.trim()).length
    if (unanswered > 0 && !window.confirm(`${unanswered} question${unanswered > 1 ? 's are' : ' is'} blank and will count as wrong. Submit anyway?`)) return
    setError(''); setPhase('submitting')
    try {
      setResult(await api.post(`/quizzes/${quiz.id}/submit`, { answers }))
      setPhase('results')
    } catch (err) { setError(err.message); setPhase('taking') }
  }

  const q = quiz?.questions[index]
  const last = quiz && index === quiz.questions.length - 1

  return (
    <div ref={scope}>
      {phase === 'loading' && <Loader messages={['Loading your topics']} />}

      {phase === 'setup' && (
        <>
          <PageHeader title="Diagnostic quiz">
            Two questions per topic, written from your own notes. Each one shows the page it came from.
          </PageHeader>
          {topics.length === 0 ? (
            <div className="card p-8" data-intro>
              <p className="text-lg">You need a topic map first.</p>
              <Link to="/upload" className="btn-primary mt-4">Upload your materials</Link>
            </div>
          ) : (
            <div data-intro className="card p-6 md:p-8">
              <h2 className="text-xl font-bold">Which topics should we test?</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {topics.map((t) => (
                  <button key={t.id} onClick={() => toggle(t.id)} aria-pressed={selected.includes(t.id)}
                    className={`rounded-full border-2 px-4 py-2 text-sm font-medium transition-colors ${selected.includes(t.id) ? 'border-teal bg-teal-soft text-teal' : 'border-line text-ink/60'}`}>
                    {t.name}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-sm text-ink/60">Up to 10 topics per quiz.</p>
              <div className="mt-4"><Notice>{error}</Notice></div>
              <button className="btn-primary mt-6" disabled={!selected.length} onClick={generate}>Generate my quiz</button>
            </div>
          )}
        </>
      )}

      {phase === 'generating' && <Loader messages={['Searching your notes for each topic', 'Writing questions from what we found', 'Checking every question has a source']} />}
      {phase === 'submitting' && <Loader messages={['Marking your answers', 'Working out what went wrong', 'Updating your gap report']} />}

      {phase === 'taking' && q && (
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 h-2 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuemin={0} aria-valuemax={quiz.questions.length} aria-valuenow={index + 1}>
            <div className="h-full rounded-full bg-teal transition-all duration-500" style={{ width: `${((index + 1) / quiz.questions.length) * 100}%` }} />
          </div>
          {skipped.length > 0 && <div className="mb-4"><Notice>Your notes don't cover: {skipped.join(', ')}. Those topics were left out.</Notice></div>}
          <Question q={q} index={index} total={quiz.questions.length} value={answers[q.id]} onChange={(v) => setAnswers({ ...answers, [q.id]: v })} />
          <div className="mt-4"><Notice>{error}</Notice></div>
          <div className="mt-6 flex justify-between gap-3">
            <button className="btn-ghost" disabled={index === 0} onClick={() => setIndex(index - 1)}>Back</button>
            {last ? <button className="btn-primary" onClick={submit}>Submit answers</button>
              : <button className="btn-primary" onClick={() => setIndex(index + 1)}>Next question</button>}
          </div>
        </div>
      )}

      {phase === 'results' && result && <Review result={result} plan={result.plan_updated} />}
    </div>
  )
}
