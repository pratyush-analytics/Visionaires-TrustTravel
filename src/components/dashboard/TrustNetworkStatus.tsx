import { Network, ArrowDownUp } from 'lucide-react'
import { TRUST_NETWORK } from '@/lib/demo-data'
import SectionHeader from '@/components/ui/SectionHeader'

const STAT_ITEMS = [
  { label: 'Participants',        value: TRUST_NETWORK.participants.toString() },
  { label: 'Verified Nodes',      value: TRUST_NETWORK.verifiedNodes.toString() },
  { label: 'Transactions Today',  value: TRUST_NETWORK.transactionsToday.toLocaleString() },
  { label: 'Verification Rate',   value: TRUST_NETWORK.verificationRate },
]

export default function TrustNetworkStatus() {
  return (
    <div className="card h-full flex flex-col gap-5">
      <SectionHeader
        title="Trust Network Status"
        subtitle="Live demo — synthetic data"
      />

      {/* Status banner */}
      <div className="flex items-center gap-3 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-100 flex-shrink-0">
          <Network size={16} className="text-emerald-600" />
        </div>
        <div>
          <p className="text-xs font-semibold text-emerald-800">Network Operational</p>
          <p className="text-[11px] text-emerald-600">All nodes responding normally</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="text-xs font-bold text-emerald-700">Live</span>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        {STAT_ITEMS.map((stat) => (
          <div key={stat.label} className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <p className="text-lg font-bold text-slate-900">{stat.value}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Stakeholder chain */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-3">
          Stakeholder Chain
        </p>
        <div className="flex flex-col items-center gap-0">
          {TRUST_NETWORK.stakeholders.map((stakeholder, index) => (
            <div key={stakeholder} className="flex flex-col items-center">
              <div className="px-4 py-1.5 bg-white border border-slate-200 rounded-md w-full max-w-[180px] text-center">
                <span className="text-xs font-medium text-slate-700">{stakeholder}</span>
              </div>
              {index < TRUST_NETWORK.stakeholders.length - 1 && (
                <div className="flex flex-col items-center py-0.5">
                  <ArrowDownUp size={12} className="text-slate-300" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
