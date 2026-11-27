import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// Used on long lists (plan days, quiz review) so content eases in as you scroll to it
export default function Reveal({ children, className = '', y = 28 }) {
  const ref = useRef(null)
  useGSAP(() => {
    gsap.from(ref.current, {
      y, opacity: 0, duration: 0.7, ease: 'power3.out',
      scrollTrigger: { trigger: ref.current, start: 'top 90%', once: true },
    })
  }, { scope: ref })
  return <div ref={ref} className={className}>{children}</div>
}
