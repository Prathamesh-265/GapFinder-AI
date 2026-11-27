import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { MessageCircle, Send, X } from 'lucide-react'
import { api } from '../lib/api'
import { useChat } from '../context/ChatContext'
import Notice from './Notice'

const GREETING = { role: 'assistant', content: 'Pick a topic and ask me to explain it. I only answer from the files you uploaded, and I will show where each answer came from.', sources: [] }

export default function TopicChat() {
  const { open, topic, setTopic, openChat, closeChat } = useChat()
  const [topics, setTopics] = useState([])
  const [messages, setMessages] = useState([GREETING])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const panel = useRef(null)
  const listEnd = useRef(null)

  useGSAP(() => {
    gsap.to(panel.current, { xPercent: open ? 0 : 105, duration: 0.5, ease: 'power3.out' })
  }, { dependencies: [open] })

  useEffect(() => {
    if (!open) return
    api.get('/topics').then((d) => setTopics(d.topics)).catch(() => {})
  }, [open])

  useEffect(() => { listEnd.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, busy])

  async function send(e) {
    e.preventDefault()
    const message = text.trim()
    if (!message || busy) return
    const history = messages.filter((m) => m !== GREETING).map(({ role, content }) => ({ role, content }))
    setMessages((m) => [...m, { role: 'user', content: message }])
    setText(''); setError(''); setBusy(true)
    try {
      const res = await api.post('/chat', { message, topic_id: topic?.id ?? null, history })
      setMessages((m) => [...m, { role: 'assistant', content: res.answer, sources: res.sources }])
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button onClick={() => openChat()} aria-label="Open the topic tutor"
        className="fixed bottom-20 right-4 z-30 flex items-center gap-2 rounded-full bg-teal px-4 py-3 text-sm font-semibold text-white shadow-lift transition-colors hover:bg-ink md:bottom-6 md:right-6">
        <MessageCircle size={18} /> Explain a topic
      </button>

      <aside ref={panel} style={{ transform: 'translateX(105%)' }} aria-hidden={!open}
        className="fixed right-0 top-0 z-40 flex h-full w-full flex-col border-l border-line bg-white shadow-2xl sm:w-[420px]">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-display text-lg font-bold">Topic tutor</h2>
          <button onClick={closeChat} className="rounded-full p-2 hover:bg-ink/5" aria-label="Close"><X size={18} /></button>
        </div>

        <div className="border-b border-line px-5 py-3">
          <label htmlFor="chat-topic" className="label">Topic</label>
          <select id="chat-topic" className="input" value={topic?.id ?? ''}
            onChange={(e) => setTopic(topics.find((t) => t.id === Number(e.target.value)) || null)}>
            <option value="">Any topic in my notes</option>
            {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>

        <div data-lenis-prevent className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {messages.map((m, i) => (
            <div key={i} className={m.role === 'user' ? 'flex justify-end' : ''}>
              <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${m.role === 'user' ? 'bg-ink text-white' : 'bg-paper'}`}>
                <p className="whitespace-pre-wrap">{m.content}</p>
                {m.sources?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[...new Set(m.sources.map((s) => s.citation))].map((c) => (
                      <span key={c} className="rounded-full bg-teal-soft px-2.5 py-0.5 text-xs font-medium text-teal">{c}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && <p className="text-sm text-ink/60">Looking through your notes...</p>}
          <Notice>{error}</Notice>
          <div ref={listEnd} />
        </div>

        <form onSubmit={send} className="flex gap-2 border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <input className="input" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
            placeholder="Ask about this topic" aria-label="Your question" />
          <button className="btn-primary !px-4" disabled={busy || !text.trim()} aria-label="Send"><Send size={16} /></button>
        </form>
      </aside>
    </>
  )
}
