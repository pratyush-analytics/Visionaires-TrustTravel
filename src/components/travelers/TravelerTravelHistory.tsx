import { Plane, Hotel, CheckCircle2, XCircle } from 'lucide-react'
import type { TravelHistoryEvent, HistoryEventType, HistoryEventStatus } from '@/lib/traveler-data'

function eventIcon(type: HistoryEventType): React.ReactNode {
  switch (type) {
    case 'Flight': return <Plane size={13} />
    case 'Hotel':  return <Hotel size={13} />
  }
}

function iconBg(type: HistoryEventType): string {
  return type === 'Flight' ? 'bg-sky-100 text-sky-600' : 'bg-amber-100 text-amber-600'
}

function statusIcon(status: HistoryEventStatus): React.ReactNode {
  return status === 'Completed'
    ? <CheckCircle2 size={13} className="text-emerald-500" />
    : <XCircle size={13} className="text-rose-400" />
}

interface TravelerTravelHistoryProps {
  history: TravelHistoryEvent[]
}

export default function TravelerTravelHistory({ history }: TravelerTravelHistoryProps) {
  if (history.length === 0) {
    return (
      <div className="py-6 text-center">
        <p className="text-xs text-slate-400">No travel history recorded yet.</p>
      </div>
    )
  }

  // Sort by most recent first
  const sorted = [...history].sort((a, b) => b.sortDate.localeCompare(a.sortDate))

  return (
    <div className="relative">
      {/* Vertical timeline line */}
      <div className="absolute left-3.5 top-0 bottom-0 w-px bg-slate-200" aria-hidden="true" />

      <div className="space-y-0">
        {sorted.map((evt, i) => (
          <div key={evt.id} className="flex items-start gap-3 pb-4 last:pb-0 relative">
            {/* Timeline dot */}
            <div
              className={`flex items-center justify-center w-7 h-7 rounded-full border-2 border-white flex-shrink-0 z-10 ${iconBg(evt.type)}`}
            >
              {eventIcon(evt.type)}
            </div>

            {/* Content */}
            <div className={`flex-1 min-w-0 pb-3 ${i < sorted.length - 1 ? 'border-b border-slate-100' : ''}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-800">{evt.description}</p>
                {statusIcon(evt.status)}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[11px] text-slate-500">{evt.date}</span>
                <span className="text-slate-200">·</span>
                <span className="text-[11px] text-slate-400">{evt.type}</span>
                <span className="text-slate-200">·</span>
                <span className={`text-[11px] font-medium ${evt.status === 'Completed' ? 'text-emerald-600' : 'text-rose-500'}`}>
                  {evt.status}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
