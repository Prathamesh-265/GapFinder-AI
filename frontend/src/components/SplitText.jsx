import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

// Splits a headline into words that rise out of a mask
export default function SplitText({ text, className = '', delay = 0 }) {
  const ref = useRef(null)
  useGSAP(() => {
    gsap.from('.word-inner', { yPercent: 115, duration: 0.9, stagger: 0.07, delay, ease: 'power4.out' })
  }, { scope: ref })

  return (
    <span ref={ref} className={className} aria-label={text}>
      {text.split(' ').map((word, i) => (
        <span key={i} aria-hidden="true" className="inline-block overflow-hidden pb-[0.12em] pr-[0.22em] align-bottom">
          <span className="word-inner inline-block">{word}</span>
        </span>
      ))}
    </span>
  )
}
