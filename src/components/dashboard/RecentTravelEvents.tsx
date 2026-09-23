import type { EventStatus } from '@/types'
import { TRAVEL_EVENTS } from '@/lib/demo-data'
import SectionHeader from '@/components/ui/SectionHeader'
import StatusBadge from '@/components/ui/StatusBadge'

function statusVariant(status: EventStatus) {
  switch (status) {
    case 'Completed': return 'success' as const
    case 'Processed': return 'info' as const
    case 'Recorded':  return 'verified' as const
    case 'Pending':   return 'pending' as const
    case 'Verified':  return 'verified' as const
  }
}

export default function RecentTravelEvents() {
  return (
    <div className="card !p-0 overflow-hidden">
      <div className="px-5 pt-5 pb-3">
        <SectionHeader
          title="Recent Travel Events"
          subtitle="Synthetic demo records — not real traveler data"
        />
      </div>

      {/* Horizontally scrollable on mobile */}
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Event</th>
              <th>Traveler</th>
              <th>Service</th>
              <th>Timestamp</th>
              <th>Verification</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {TRAVEL_EVENTS.map((evt) => (
              <tr key={evt.id}>
                <td>
                  <span className="font-medium text-slate-800">{evt.event}</span>
                </td>
                <td className="text-slate-600">{evt.traveler}</td>
                <td className="text-slate-500 font-mono text-xs">{evt.service}</td>
                <td className="text-slate-400 text-xs">{evt.timestamp}</td>
                <td>
                  <StatusBadge variant="verified" label={evt.verification} dot />
                </td>
                <td>
                  <StatusBadge variant={statusVariant(evt.status)} label={evt.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
