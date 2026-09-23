import { Network } from 'lucide-react'
import { BLOCKCHAIN_RECORDS } from '@/lib/demo-data'
import SectionHeader from '@/components/ui/SectionHeader'

export default function BlockchainActivity() {
  return (
    <div className="card flex flex-col gap-4">
      <SectionHeader
        title="Blockchain Activity"
        subtitle="Synthetic hashes — demo records only"
      />

      {/* Legend */}
      <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg">
        <Network size={14} className="text-slate-400 flex-shrink-0" />
        <span className="text-[11px] text-slate-500">
          All block numbers, hashes, and events are synthetic demo data.
        </span>
      </div>

      {/* Records */}
      <div className="space-y-0">
        {BLOCKCHAIN_RECORDS.map((record, i) => (
          <div
            key={record.block}
            className={`flex items-start gap-3 py-3 ${
              i < BLOCKCHAIN_RECORDS.length - 1 ? 'border-b border-slate-100' : ''
            }`}
          >
            {/* Block number */}
            <div className="flex-shrink-0">
              <span className="inline-block bg-slate-900 text-white rounded px-1.5 py-0.5 text-[10px] font-mono font-semibold">
                {record.block}
              </span>
            </div>

            {/* Event details */}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-slate-800">{record.event}</p>
              <p className="text-[11px] font-mono text-slate-400 mt-0.5">{record.hash}</p>
            </div>

            {/* Time + status */}
            <div className="flex-shrink-0 text-right">
              <p className="text-[11px] text-slate-400">{record.time}</p>
              <span className="inline-flex items-center gap-1 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span className="text-[10px] text-emerald-600 font-medium">{record.status}</span>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
