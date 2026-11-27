import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

export default function AnimatedNumber({ value, suffix = '', decimals = 0, className = '' }) {
  const ref = useRef(null)
  useGSAP(() => {
    const counter = { n: 0 }
    gsap.to(counter, {
      n: Number(value) || 0, duration: 1.2, ease: 'power2.out',
      onUpdate: () => { if (ref.current) ref.current.textContent = counter.n.toFixed(decimals) + suffix },
    })
  }, { dependencies: [value] })
  return <span ref={ref} className={className}>{(0).toFixed(decimals) + suffix}</span>
}
