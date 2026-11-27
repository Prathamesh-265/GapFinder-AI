const styles = {
  Weak: 'bg-weak-soft text-weak',
  Medium: 'bg-medium-soft text-medium',
  Strong: 'bg-strong-soft text-strong',
  Untested: 'bg-ink/5 text-ink/60',
}
const dots = { Weak: 'bg-weak', Medium: 'bg-medium', Strong: 'bg-strong', Untested: 'bg-ink/40' }

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${styles[status] || styles.Untested}`}>
      <span className={`h-2 w-2 rounded-full ${dots[status] || dots.Untested}`} />
      {status}
    </span>
  )
}
