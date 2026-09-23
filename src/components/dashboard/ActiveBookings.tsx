import type { BookingStatus } from '@/types'
import { ACTIVE_BOOKINGS } from '@/lib/demo-data'
import SectionHeader from '@/components/ui/SectionHeader'
import StatusBadge from '@/components/ui/StatusBadge'

function bookingStatusVariant(status: BookingStatus) {
  switch (status) {
    case 'Confirmed':  return 'success' as const
    case 'Processing': return 'pending' as const
    case 'Cancelled':  return 'error' as const
    case 'Completed':  return 'neutral' as const
  }
}

function TypePill({ type }: { type: string }) {
  const style = type === 'Flight + Hotel'
    ? 'bg-violet-50 text-violet-700 border border-violet-200'
    : 'bg-sky-50 text-sky-700 border border-sky-200'

  return <span className={`badge text-[11px] ${style}`}>{type}</span>
}

export default function ActiveBookings() {
  return (
    <div className="card !p-0 overflow-hidden">
      <div className="px-5 pt-5 pb-3">
        <SectionHeader
          title="Active Bookings"
          subtitle="Synthetic demo — fictional booking IDs and names"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Booking ID</th>
              <th>Traveler</th>
              <th>Route</th>
              <th>Date</th>
              <th>Type</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {ACTIVE_BOOKINGS.map((booking) => (
              <tr key={booking.id}>
                <td>
                  <span className="font-mono text-xs font-semibold text-brand-700">
                    {booking.id}
                  </span>
                </td>
                <td className="font-medium text-slate-800">{booking.traveler}</td>
                <td>
                  <span className="font-mono text-xs text-slate-600 font-medium">
                    {booking.route}
                  </span>
                </td>
                <td className="text-slate-500 text-xs">{booking.date}</td>
                <td><TypePill type={booking.type} /></td>
                <td>
                  <StatusBadge
                    variant={bookingStatusVariant(booking.status)}
                    label={booking.status}
                    dot
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
