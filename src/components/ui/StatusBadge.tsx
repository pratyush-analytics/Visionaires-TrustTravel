type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral' | 'verified' | 'pending'

interface StatusBadgeProps {
  variant: BadgeVariant
  label: string
  dot?: boolean
}

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  success:  'bg-emerald-50 text-emerald-700 border border-emerald-200',
  warning:  'bg-amber-50 text-amber-700 border border-amber-200',
  error:    'bg-rose-50 text-rose-700 border border-rose-200',
  info:     'bg-brand-50 text-brand-700 border border-brand-200',
  neutral:  'bg-slate-100 text-slate-600 border border-slate-200',
  verified: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  pending:  'bg-amber-50 text-amber-700 border border-amber-200',
}

const DOT_COLORS: Record<BadgeVariant, string> = {
  success:  'bg-emerald-500',
  warning:  'bg-amber-500',
  error:    'bg-rose-500',
  info:     'bg-brand-500',
  neutral:  'bg-slate-400',
  verified: 'bg-emerald-500',
  pending:  'bg-amber-500',
}

export default function StatusBadge({ variant, label, dot = false }: StatusBadgeProps) {
  return (
    <span className={`badge ${VARIANT_STYLES[variant]}`}>
      {dot && <span className={`status-dot ${DOT_COLORS[variant]}`} />}
      {label}
    </span>
  )
}
