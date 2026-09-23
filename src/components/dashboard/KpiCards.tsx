import {
  Users,
  CalendarCheck,
  ShieldCheck,
  BriefcaseMedical,
  Zap,
  TrendingUp,
  TrendingDown,
} from 'lucide-react'
import type { KpiMetric } from '@/types'
import { KPI_METRICS } from '@/lib/demo-data'

const ICON_MAP: Record<string, React.ReactNode> = {
  Users:            <Users size={18} />,
  CalendarCheck:    <CalendarCheck size={18} />,
  ShieldCheck:      <ShieldCheck size={18} />,
  BriefcaseMedical: <BriefcaseMedical size={18} />,
  Zap:              <Zap size={18} />,
}

const ICON_BG: Record<string, string> = {
  travelers: 'bg-violet-50 text-violet-600',
  bookings:  'bg-sky-50 text-sky-600',
  events:    'bg-emerald-50 text-emerald-600',
  baggage:   'bg-amber-50 text-amber-600',
  insurance: 'bg-rose-50 text-rose-600',
  refunds:   'bg-brand-50 text-brand-600',
}

function KpiCard({ metric }: { metric: KpiMetric }) {
  const icon = ICON_MAP[metric.icon] ?? <Zap size={18} />
  const iconStyle = ICON_BG[metric.id] ?? 'bg-slate-50 text-slate-600'

  return (
    <div className="card-compact flex flex-col gap-3">
      {/* Icon + delta row */}
      <div className="flex items-center justify-between">
        <div className={`flex items-center justify-center w-9 h-9 rounded-lg ${iconStyle}`}>
          {icon}
        </div>
        <span
          className={`badge text-[11px] font-semibold ${
            metric.deltaPositive ? 'delta-positive' : 'delta-negative'
          }`}
        >
          {metric.deltaPositive ? (
            <TrendingUp size={11} />
          ) : (
            <TrendingDown size={11} />
          )}
          {metric.delta}
        </span>
      </div>

      {/* Value */}
      <div>
        <p className="text-2xl font-bold text-slate-900 leading-tight">{metric.value}</p>
        <p className="text-xs font-medium text-slate-600 mt-0.5">{metric.label}</p>
        <p className="text-[11px] text-slate-400 mt-0.5">{metric.description}</p>
      </div>
    </div>
  )
}

export default function KpiCards() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
      {KPI_METRICS.map((metric) => (
        <KpiCard key={metric.id} metric={metric} />
      ))}
    </div>
  )
}
