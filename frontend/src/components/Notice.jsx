import { AlertCircle, CheckCircle2 } from 'lucide-react'

export default function Notice({ type = 'error', children }) {
  if (!children) return null
  const ok = type === 'success'
  return (
    <div role={ok ? 'status' : 'alert'}
      className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm ${ok ? 'bg-strong-soft text-strong' : 'bg-weak-soft text-weak'}`}>
      {ok ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> : <AlertCircle size={18} className="mt-0.5 shrink-0" />}
      <span>{children}</span>
    </div>
  )
}
