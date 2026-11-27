import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Trash2, UploadCloud } from 'lucide-react'
import { api } from '../lib/api'
import { usePageIntro } from '../hooks/usePageIntro'
import PageHeader from '../components/PageHeader'
import TopicTree from '../components/TopicTree'
import Loader from '../components/Loader'
import Notice from '../components/Notice'
import Reveal from '../components/Reveal'

const SLOTS = [
  { type: 'syllabus', title: 'Syllabus', hint: 'The list of topics you need to cover' },
  { type: 'study_material', title: 'Study material', hint: 'Textbook chapters and your notes' },
  { type: 'past_paper', title: 'Past papers', hint: 'Old exam questions, to see what gets asked most' },
]

function DropSlot({ slot, docs, onUploaded, onDelete }) {
  const input = useRef(null)
  const [over, setOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function send(files) {
    setError('')
    for (const file of files) {
      setBusy(true)
      try {
        const form = new FormData()
        form.append('doc_type', slot.type)
        form.append('file', file)
        onUploaded(await api.upload('/documents', form))
      } catch (err) {
        setError(`${file.name}: ${err.message}`)
      }
    }
    setBusy(false)
  }

  return (
    <div className="card flex flex-col p-5">
      <h3 className="text-xl font-bold">{slot.title}</h3>
      <p className="mt-1 text-sm text-ink/60">{slot.hint}</p>

      <button type="button" onClick={() => input.current.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); send([...e.dataTransfer.files]) }}
        className={`mt-4 flex flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-sm transition-colors ${over ? 'border-teal bg-teal-soft' : 'border-line hover:border-teal'}`}>
        <UploadCloud size={24} className="text-teal" />
        <span className="font-medium">{busy ? 'Reading your file...' : 'Drop files or tap to browse'}</span>
        <span className="text-xs text-ink/50">PDF or .txt, up to 10 MB</span>
      </button>
      <input ref={input} type="file" accept=".pdf,.txt" multiple hidden
        onChange={(e) => { send([...e.target.files]); e.target.value = '' }} />

      <div className="mt-3"><Notice>{error}</Notice></div>

      <ul className="mt-3 space-y-2">
        {docs.map((d) => (
          <li key={d.id} className="flex items-center gap-3 rounded-xl bg-paper px-3 py-2.5 text-sm">
            <FileText size={16} className="shrink-0 text-teal" />
            <span className="min-w-0 flex-1 truncate font-medium">{d.filename}</span>
            <span className="shrink-0 text-xs text-ink/50">{d.chunk_count} chunks</span>
            <button onClick={() => onDelete(d)} aria-label={`Delete ${d.filename}`} className="rounded p-1 text-ink/50 hover:text-weak"><Trash2 size={15} /></button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Upload() {
  const scope = usePageIntro()
  const [docs, setDocs] = useState([])
  const [topics, setTopics] = useState([])
  const [hasAttempts, setHasAttempts] = useState(false)
  const [building, setBuilding] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const [d, t] = await Promise.all([api.get('/documents'), api.get('/topics')])
      setDocs(d); setTopics(t.topics); setHasAttempts(t.has_attempts)
    } catch (err) { setError(err.message) }
  }, [])
  useEffect(() => { load() }, [load])

  async function removeDoc(doc) {
    try {
      await api.del(`/documents/${doc.id}`)
      setDocs((list) => list.filter((d) => d.id !== doc.id))
    } catch (err) { setError(err.message) }
  }

  async function buildMap() {
    if (hasAttempts && !window.confirm('Rebuilding the topic map clears your quiz history and revision plan. Continue?')) return
    setError(''); setBuilding(true)
    try {
      const res = await api.post('/topics/build')
      setTopics(res.topics); setHasAttempts(false)
    } catch (err) { setError(err.message) }
    finally { setBuilding(false) }
  }

  const has = (type) => docs.some((d) => d.doc_type === type)
  const ready = has('syllabus') && has('study_material')

  return (
    <div ref={scope}>
      <PageHeader title="Start with your own material">
        Everything GapFinder asks you comes from these files, so every question can point back to a page.
      </PageHeader>

      <div data-intro className="grid gap-5 md:grid-cols-3">
        {SLOTS.map((slot) => (
          <DropSlot key={slot.type} slot={slot} docs={docs.filter((d) => d.doc_type === slot.type)}
            onUploaded={(doc) => setDocs((list) => [doc, ...list])} onDelete={removeDoc} />
        ))}
      </div>

      <section data-intro className="card mt-8 p-6 md:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold">Topic map</h2>
            <p className="mt-1 max-w-xl text-sm text-ink/70">
              {ready ? 'Build the map from your syllabus. Past-paper questions are matched to topics so we know which ones matter most.'
                : 'Upload a syllabus and some study material to unlock this step. Past papers are optional.'}
            </p>
          </div>
          <button className="btn-primary shrink-0" disabled={!ready || building} onClick={buildMap}>
            {topics.length ? 'Rebuild topic map' : 'Build topic map'}
          </button>
        </div>

        <div className="mt-4"><Notice>{error}</Notice></div>
        {building && <Loader messages={['Reading your syllabus', 'Finding questions in the past papers', 'Matching questions to topics']} />}
        {!building && topics.length > 0 && (
          <Reveal className="mt-6">
            <TopicTree topics={topics} />
            <Link to="/quiz" className="btn-primary mt-6">Take the diagnostic quiz</Link>
          </Reveal>
        )}
      </section>
    </div>
  )
}
