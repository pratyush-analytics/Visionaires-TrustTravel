import { AlertCircle, Inbox, Loader2, CheckCircle2 } from 'lucide-react'

type StateType = 'loading' | 'empty' | 'error' | 'success'

interface EmptyStateProps {
  type: StateType
  title: string
  description?: string
}

const CONFIG = {
  loading: {
    icon: <Loader2 size={28} className="text-brand-400 animate-spin" />,
    bg: 'bg-brand-50',
  },
  empty: {
    icon: <Inbox size={28} className="text-slate-400" />,
    bg: 'bg-slate-50',
  },
  error: {
    icon: <AlertCircle size={28} className="text-rose-400" />,
    bg: 'bg-rose-50',
  },
  success: {
    icon: <CheckCircle2 size={28} className="text-emerald-500" />,
    bg: 'bg-emerald-50',
  },
}

export default function EmptyState({ type, title, description }: EmptyStateProps) {
  const { icon, bg } = CONFIG[type]

  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
      <div className={`flex items-center justify-center w-14 h-14 rounded-2xl ${bg} mb-4`}>
        {icon}
      </div>
      <p className="text-sm font-medium text-slate-700 mb-1">{title}</p>
      {description && (
        <p className="text-xs text-slate-500 max-w-xs leading-relaxed">{description}</p>
      )}
    </div>
  )
}
