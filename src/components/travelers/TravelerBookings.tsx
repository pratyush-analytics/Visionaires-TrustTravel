import { Plane, Hotel, Layers } from 'lucide-react'
import type { TravelerBooking, TravelerBookingType, TravelerBookingStatus } from '@/lib/traveler-data'
import StatusBadge from '@/components/ui/StatusBadge'

function bookingIcon(type: TravelerBookingType): React.ReactNode {
  switch (type) {
    case 'Flight':        return <Plane size={14} />
    case 'Hotel':         return <Hotel size={14} />
    case 'Flight + Hotel': return <Layers size={14} />
  }
}

function bookingStatusVariant(status: TravelerBookingStatus) {
  switch (status) {
    case 'Confirmed':  return 'success' as const
    case 'Processing': return 'pending' as const
    case 'Completed':  return 'neutral' as const
    case 'Cancelled':  return 'error' as const
  }
}

interface TravelerBookingsProps {
  bookings: TravelerBooking[]
}

export default function TravelerBookings({ bookings }: TravelerBookingsProps) {
  if (bookings.length === 0) {
    return (
      <div className="py-6 text-center">
        <p className="text-xs text-slate-400">No bookings associated with this traveler.</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {bookings.map(b => (
        <div
          key={b.id}
          className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg bg-slate-50"
        >
          {/* Type icon */}
          <div className="flex items-center justify-center w-7 h-7 rounded-md bg-white border border-slate-200 text-slate-500 flex-shrink-0">
            {bookingIcon(b.type)}
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-semibold text-brand-700">{b.id}</span>
              <span className="text-[10px] text-slate-400">{b.type}</span>
            </div>
            <p className="text-xs text-slate-700 font-medium truncate">{b.routeOrProperty}</p>
            <p className="text-[11px] text-slate-400">{b.date}</p>
          </div>

          {/* Status */}
          <StatusBadge variant={bookingStatusVariant(b.status)} label={b.status} />
        </div>
      ))}
      <p className="text-[10px] text-slate-400 text-center pt-1">
        Demo data — prototype bookings only
      </p>
    </div>
  )
}
