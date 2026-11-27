import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

// One short entrance for whatever is marked data-intro on the page. Runs once per page load.
export function usePageIntro() {
  const scope = useRef(null)
  useGSAP(() => {
    gsap.from('[data-intro]', {
      y: 24, opacity: 0, duration: 0.7, stagger: 0.07, ease: 'power3.out', clearProps: 'all',
    })
  }, { scope })
  return scope
}
