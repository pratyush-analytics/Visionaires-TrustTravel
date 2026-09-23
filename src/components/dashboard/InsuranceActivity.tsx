import type { RecentClaim } from '@/types'
import { INSURANCE_SUMMARY } from '@/lib/demo-data'
import SectionHeader from '@/components/ui/SectionHeader'
import StatusBadge from '@/components/ui/StatusBadge'

const STAT_ITEMS = [
  { label: 'Active Policies',       value: INSURANCE_SUMMARY.activePolicies,       color: 'text-emerald-600' },
  { label: 'Claims Processing',     value: INSURANCE_SUMMARY.claimsProcessing,     color: 'text-amber-600' },
  { label: 'Automated Payouts',     value: INSURANCE_SUMMARY.automatedPayouts,     color: 'text-brand-600' },
  { label: 'Pending Verification',  value: INSURANCE_SUMMARY.pendingVerification,  color: 'text-rose-600' },
]

function claimBadgeVariant(status: RecentClaim['status']) {
  switch (status) {
    case 'Approved':   return 'success' as const
    case 'Processing': return 'pending' as const
    case 'Pending':    return 'warning' as const
  }
}

export default function InsuranceActivity() {
  return (
    <div className="card flex flex-col gap-4">
      <SectionHeader
        title="Insurance Activity"
        subtitle="Synthetic demo data"
      />

      {/* Summary grid */}
      <div className="grid grid-cols-2 gap-2">
        {STAT_ITEMS.map((stat) => (
          <div key={stat.label} className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-tight">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Recent claims */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-2">
          Recent Claims
        </p>
        <div className="space-y-2">
          {INSURANCE_SUMMARY.recentClaims.map((claim) => (
            <div
              key={claim.id}
              className="flex items-center justify-between gap-2 py-2 border-b border-slate-100 last:border-0"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-800 truncate">{claim.traveler}</p>
                <p className="text-[11px] text-slate-500 truncate">{claim.type}</p>
              </div>
              <div className="flex flex-col items-end gap-1 flex-shrink-0">
                <span className="text-xs font-semibold text-slate-700">{claim.amount}</span>
                <StatusBadge variant={claimBadgeVariant(claim.status)} label={claim.status} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
