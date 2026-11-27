import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

// Topic map with a bar showing how often each topic shows up in past papers
export default function TopicTree({ topics }) {
  const ref = useRef(null)
  const max = Math.max(1, ...topics.map((t) => t.past_paper_frequency))

  useGSAP(() => {
    gsap.from('.freq-bar', { scaleX: 0, transformOrigin: 'left center', duration: 0.9, stagger: 0.05, ease: 'power3.out' })
    gsap.from('.topic-row', { opacity: 0, y: 14, duration: 0.5, stagger: 0.05 })
  }, { scope: ref, dependencies: [topics.length] })

  return (
    <ul ref={ref} className="divide-y divide-line">
      {topics.map((t) => (
        <li key={t.id} className="topic-row py-4">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-lg font-bold">{t.name}</h3>
            <span className="shrink-0 text-sm text-ink/60">
              {t.past_paper_frequency ? `${t.past_paper_frequency} past-paper question${t.past_paper_frequency > 1 ? 's' : ''}` : 'not in past papers'}
            </span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-ink/5">
            <div className="freq-bar h-full rounded-full bg-teal" style={{ width: `${(t.past_paper_frequency / max) * 100}%` }} />
          </div>
          {t.subtopics.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {t.subtopics.map((s) => (
                <span key={s.id} className="rounded-full bg-teal-soft px-3 py-1 text-xs font-medium text-teal">{s.name}</span>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
