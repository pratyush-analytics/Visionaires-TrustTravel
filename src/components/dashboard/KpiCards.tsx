import type { ReactNode } from 'react'

export interface DashboardMetric {
  id: string
  label: string
  value: number
  description: string
  icon: ReactNode
  color: string
}

export default function KpiCards({ metrics }: { metrics: DashboardMetric[] }) {
  return <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
    {metrics.map((metric) => <article key={metric.id} className="card-compact flex min-h-32 flex-col justify-between gap-4">
      <div className="flex items-center justify-between">
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${metric.color}`}>{metric.icon}</span>
        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">API data</span>
      </div>
      <div>
        <p className="text-2xl font-bold leading-tight text-slate-900">{metric.value.toLocaleString()}</p>
        <p className="mt-0.5 text-xs font-semibold text-slate-700">{metric.label}</p>
        <p className="mt-0.5 text-[11px] text-slate-400">{metric.description}</p>
      </div>
    </article>)}
  </div>
}
