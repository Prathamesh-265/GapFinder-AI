import { useEffect, useState } from 'react'

// Shows a spinner and cycles through plain-language messages during slow AI calls
export default function Loader({ messages = ['Working on it'], className = '' }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (messages.length < 2) return
    const id = setInterval(() => setI((n) => (n + 1) % messages.length), 2600)
    return () => clearInterval(id)
  }, [messages])
  return (
    <div className={`flex flex-col items-center gap-4 py-16 text-center ${className}`} role="status">
      <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-line border-t-teal" />
      <p className="text-sm text-ink/70">{messages[i]}</p>
    </div>
  )
}
