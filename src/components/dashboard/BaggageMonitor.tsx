import { BriefcaseMedical } from 'lucide-react'
import { BAGGAGE_STATUSES } from '@/lib/demo-data'
import SectionHeader from '@/components/ui/SectionHeader'

const TOTAL = BAGGAGE_STATUSES.reduce((acc, s) => acc + s.count, 0)

export default function BaggageMonitor() {
  return (
    <div className="card flex flex-col gap-4">
      <SectionHeader
        title="Baggage Monitor"
        subtitle="Demo data across tracked checkpoints"
      />

      {/* Total */}
      <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-amber-100">
          <BriefcaseMedical size={18} className="text-amber-600" />
        </div>
        <div>
          <p className="text-xl font-bold text-slate-900">{TOTAL.toLocaleString()}</p>
          <p className="text-xs text-slate-500">Total Tracked Bags</p>
        </div>
      </div>

      {/* Progress bars */}
      <div className="space-y-3">
        {BAGGAGE_STATUSES.map((entry) => {
          const pct = Math.round((entry.count / TOTAL) * 100)
          return (
            <div key={entry.phase}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-slate-600">{entry.phase}</span>
                <span className="text-xs text-slate-500">
                  {entry.count.toLocaleString()}
                  <span className="text-slate-300 ml-1">({pct}%)</span>
                </span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${entry.color}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
