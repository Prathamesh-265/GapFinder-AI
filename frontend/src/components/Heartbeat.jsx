import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

const PATH = 'M0 90 H180 l14 -10 14 10 H300 l12 14 22 -88 26 130 20 -56 H470 q28 -34 56 0 H640 l12 14 22 -88 26 130 20 -56 H790 q28 -34 56 0 H1200'

// The signature moment of the app: a pulse that draws itself across the screen, over and over.
export default function Heartbeat({ className = '' }) {
  const path = useRef(null)
  useGSAP(() => {
    const el = path.current
    const len = el.getTotalLength()
    gsap.set(el, { strokeDasharray: len, strokeDashoffset: len, opacity: 1 })
    gsap.timeline({ repeat: -1, repeatDelay: 0.4 })
      .to(el, { strokeDashoffset: 0, duration: 2.8, ease: 'none' })
      .to(el, { opacity: 0, duration: 0.8, ease: 'power1.in' })
      .set(el, { strokeDashoffset: len })
      .set(el, { opacity: 1 })
  })
  return (
    <svg viewBox="0 0 1200 180" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path ref={path} d={PATH} fill="none" stroke="#0F766E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
