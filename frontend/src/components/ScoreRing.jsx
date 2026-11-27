import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import AnimatedNumber from './AnimatedNumber'

export default function ScoreRing({ value, size = 160, label = 'overall' }) {
  const ring = useRef(null)
  const r = 54
  const circ = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, value ?? 0))
  const color = pct < 50 ? '#D9363E' : pct < 80 ? '#B7790C' : '#238C5C'

  useGSAP(() => {
    gsap.fromTo(ring.current, { strokeDashoffset: circ }, { strokeDashoffset: circ * (1 - pct / 100), duration: 1.4, ease: 'power3.out' })
  }, { dependencies: [pct] })

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="-rotate-90" width={size} height={size}>
        <circle cx="60" cy="60" r={r} fill="none" stroke="#E4EBE8" strokeWidth="10" />
        <circle ref={ring} cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {value == null ? <span className="font-display text-3xl font-bold">-</span>
          : <AnimatedNumber value={pct} suffix="%" className="font-display text-3xl font-bold" />}
        <span className="text-xs text-ink/60">{label}</span>
      </div>
    </div>
  )
}
