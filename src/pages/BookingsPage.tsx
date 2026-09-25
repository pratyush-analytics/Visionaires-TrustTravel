import { useState, useMemo, useEffect } from 'react'
import {
  CalendarCheck,
  Plane,
  Hotel,
  X,
  ShieldCheck,
  Clock,
  MapPin,
  Luggage,
  Users,
  ChevronRight,
} from 'lucide-react'
import type { Booking, BookingStatus, FlightBookingDetails, HotelBookingDetails } from '@/lib/booking-data'
import { formatINR } from '@/lib/booking-data'
import StatusBadge from '@/components/ui/StatusBadge'
import EmptyState from '@/components/ui/EmptyState'
import { api } from '@/lib/api'
import type { BookingApiRecord } from '@/lib/api'

// ─── Filter types ─────────────────────────────────────────────────

type BookingFilter = 'All' | 'Flight' | 'Hotel' | 'Confirmed' | 'Cancelled'

// ─── Helpers ─────────────────────────────────────────────────────

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

function parseDetails(value: string | null): Record<string, unknown> | undefined {
  if (!value) return undefined
  try {
    const parsed: unknown = JSON.parse(value)
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : undefined
  } catch {
    return undefined
  }
}

function isFlightDetails(value: Record<string, unknown> | undefined): value is Record<string, unknown> & FlightBookingDetails {
  return !!value && ['flightId', 'airline', 'flightNumber', 'originCode', 'originCity', 'destinationCode', 'destinationCity', 'departure', 'arrival', 'duration', 'stops', 'cabinClass', 'checkedBaggage', 'extraBaggage', 'pnr']
    .every((key) => typeof value[key] === 'string')
}

function isHotelDetails(value: Record<string, unknown> | undefined): value is Record<string, unknown> & HotelBookingDetails {
  return !!value && ['hotelId', 'hotelName', 'city', 'location', 'roomType', 'checkIn', 'checkOut']
    .every((key) => typeof value[key] === 'string')
    && ['nights', 'guests', 'rooms', 'pricePerNight'].every((key) => typeof value[key] === 'number')
}

function mapBooking(record: BookingApiRecord): Booking {
  const details = parseDetails(record.details)
  const statusMap: Record<BookingApiRecord['status'], BookingStatus> = {
    PENDING: 'Pending',
    CONFIRMED: 'Confirmed',
    CANCELLED: 'Cancelled',
    COMPLETED: 'Completed',
    REFUND_PENDING: 'Refund Pending',
    REFUNDED: 'Refunded',
  }
  const origin = record.origin ?? undefined
  const destination = record.destination ?? undefined
  return {
    id: record.bookingId,
    bookingId: record.bookingId,
    pnr: record.pnr,
    travelerId: record.travelerId,
    travelerName: record.traveler.name,
    type: record.type === 'FLIGHT' ? 'Flight' : 'Hotel',
    status: statusMap[record.status],
    provider: record.provider,
    origin,
    destination,
    displayRoute: origin && destination ? `${origin} → ${destination}` : record.provider,
    travelDate: record.travelDate ?? undefined,
    amount: record.amount,
    baseFare: record.amount,
    taxes: 0,
    extraCharges: 0,
    total: record.amount,
    currency: record.currency,
    details: record.details ?? undefined,
    blockchainHash: record.blockchainHash ?? undefined,
    createdAt: record.createdAt,
    ...(record.type === 'FLIGHT' && isFlightDetails(details) ? { flightDetails: details } : {}),
    ...(record.type === 'HOTEL' && isHotelDetails(details) ? { hotelDetails: details } : {}),
  }
}

function typeIcon(type: 'Flight' | 'Hotel') {
  return type === 'Flight'
    ? <Plane size={13} className="text-brand-600" />
    : <Hotel size={13} className="text-emerald-600" />
}

// ─── Summary cards ────────────────────────────────────────────────

function SummaryCards({ bookings }: { bookings: Booking[] }) {
  const stats = useMemo(() => ({
    total:     bookings.length,
    confirmed: bookings.filter(b => b.status === 'Confirmed').length,
    flights:   bookings.filter(b => b.type === 'Flight').length,
    hotels:    bookings.filter(b => b.type === 'Hotel').length,
  }), [bookings])

  const cards = [
    { label: 'Total Bookings',  value: stats.total,     icon: <CalendarCheck size={18} className="text-brand-600" />,   bg: 'bg-brand-50',   border: 'border-brand-100' },
    { label: 'Confirmed',       value: stats.confirmed, icon: <ShieldCheck   size={18} className="text-emerald-600" />, bg: 'bg-emerald-50', border: 'border-emerald-100' },
    { label: 'Flight Bookings', value: stats.flights,   icon: <Plane         size={18} className="text-sky-600" />,      bg: 'bg-sky-50',     border: 'border-sky-100' },
    { label: 'Hotel Bookings',  value: stats.hotels,    icon: <Hotel         size={18} className="text-violet-600" />,   bg: 'bg-violet-50',  border: 'border-violet-100' },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map(c => (
        <div key={c.label} className="card card-compact flex items-center gap-3">
          <div className={`flex items-center justify-center w-9 h-9 rounded-xl ${c.bg} border ${c.border} flex-shrink-0`}>
            {c.icon}
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 leading-none">{c.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{c.label}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Booking details drawer ───────────────────────────────────────

function BookingDetailsDrawer({
  booking,
  onClose,
}: {
  booking: Booking
  onClose: () => void
}) {
  const fd = booking.flightDetails
  const hd = booking.hotelDetails

  return (
    <>
      <div className="fixed inset-0 z-30 bg-black/30" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Booking details"
        className="fixed top-0 right-0 z-40 h-full w-full max-w-sm bg-white shadow-xl flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            {typeIcon(booking.type)}
            <span className="text-sm font-bold text-slate-800">{booking.type} Booking</span>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1.5 text-slate-400 hover:text-slate-700">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {/* Status + IDs */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-mono font-bold text-brand-700">{booking.id}</p>
              {fd && <p className="text-xs font-mono text-slate-500 mt-0.5">PNR: {fd.pnr}</p>}
            </div>
            <StatusBadge
              variant={booking.status === 'Confirmed' ? 'success' : 'error'}
              label={booking.status}
              dot
            />
          </div>
          {booking.blockchainHash && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">Ledger transaction hash</p>
              <p className="mt-1 break-all font-mono text-[10px] text-emerald-800">{booking.blockchainHash}</p>
            </div>
          )}

          {/* Traveler */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Traveler</p>
            <p className="text-sm font-semibold text-slate-800">{booking.travelerName}</p>
            <p className="text-xs font-mono text-slate-400">{booking.travelerId}</p>
          </div>

          {/* Flight-specific details */}
          {fd && (
            <>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Flight</p>
                <div className="flex items-center gap-3">
                  <div className="text-center">
                    <p className="text-lg font-bold text-slate-900">{fd.originCode}</p>
                    <p className="text-[10px] text-slate-400">{fd.originCity}</p>
                  </div>
                  <div className="flex-1 flex flex-col items-center">
                    <p className="text-[10px] text-slate-400">{fd.duration}</p>
                    <div className="w-full h-px bg-slate-300 my-1" />
                    <p className="text-[10px] text-slate-400">{fd.stops}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-slate-900">{fd.destinationCode}</p>
                    <p className="text-[10px] text-slate-400">{fd.destinationCity}</p>
                  </div>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Airline</span>
                  <span className="font-medium">{fd.airline}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Flight No.</span>
                  <span className="font-mono font-medium">{fd.flightNumber}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Departure</span>
                  <span className="font-medium">{fd.departure}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Arrival</span>
                  <span className="font-medium">{fd.arrival}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Cabin</span>
                  <span className="font-medium">{fd.cabinClass}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 flex items-center gap-1"><Luggage size={11} />Baggage</span>
                  <span className="font-medium">{fd.checkedBaggage} check-in</span>
                </div>
              </div>
            </>
          )}

          {/* Hotel-specific details */}
          {hd && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Hotel Stay</p>
              <p className="text-sm font-bold text-slate-800">{hd.hotelName}</p>
              <div className="flex items-center gap-1 text-xs text-slate-500">
                <MapPin size={10} />{hd.location}, {hd.city}
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Room</span>
                <span className="font-medium">{hd.roomType}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Check-in</span>
                <span className="font-medium">{hd.checkIn}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Check-out</span>
                <span className="font-medium">{hd.checkOut}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Duration</span>
                <span className="font-medium">{hd.nights} night{hd.nights > 1 ? 's' : ''}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500 flex items-center gap-1"><Users size={11} />Guests</span>
                <span className="font-medium">{hd.guests} guest{hd.guests > 1 ? 's' : ''} · {hd.rooms} room{hd.rooms > 1 ? 's' : ''}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Rate</span>
                <span className="font-medium">{formatINR(hd.pricePerNight)}/night</span>
              </div>
            </div>
          )}

          {/* Fare breakdown */}
          <div className="border border-slate-200 rounded-xl p-3 space-y-2">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1">Fare Breakdown</p>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Base Fare</span>
              <span className="font-medium">{formatINR(booking.baseFare)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Taxes &amp; Fees</span>
              <span className="font-medium">{formatINR(booking.taxes)}</span>
            </div>
            {booking.extraCharges > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Extra Charges</span>
                <span className="font-medium">{formatINR(booking.extraCharges)}</span>
              </div>
            )}
            <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-sm">
              <span>Total</span>
              <span className="text-brand-700">{formatINR(booking.total)}</span>
            </div>
          </div>

          {/* Meta */}
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <Clock size={11} />
            Created {fmtDate(booking.createdAt)} at {fmtTime(booking.createdAt)}
          </div>

          {/* Demo banner */}
          <div className="px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-[10px] text-amber-700 font-semibold text-center">
              DEMO BOOKING — NO REAL PAYMENT OR RESERVATION
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}

// ─── Booking row card ─────────────────────────────────────────────

function BookingCard({ booking, onView }: { booking: Booking; onView: () => void }) {
  const fd = booking.flightDetails
  const hd = booking.hotelDetails

  return (
    <div className="card !p-0 overflow-hidden hover:shadow-md transition-shadow">
      <div className="flex items-start sm:items-center gap-3 p-4 flex-col sm:flex-row">
        {/* Type icon */}
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
          booking.type === 'Flight' ? 'bg-sky-50 border border-sky-100' : 'bg-violet-50 border border-violet-100'
        }`}>
          {booking.type === 'Flight'
            ? <Plane  size={17} className="text-sky-600" />
            : <Hotel  size={17} className="text-violet-600" />
          }
        </div>

        {/* Main info */}
        <div className="flex-1 min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-bold text-slate-800">{booking.displayRoute}</span>
            <span className="badge bg-slate-100 text-slate-600 border border-slate-200">{booking.type}</span>
            <StatusBadge
              variant={booking.status === 'Confirmed' ? 'success' : 'error'}
              label={booking.status}
              dot
            />
          </div>
          <p className="text-xs text-slate-500">
            {booking.travelerName}
            {fd && ` · ${fd.airline} ${fd.flightNumber} · ${fd.departure}–${fd.arrival}`}
            {hd && ` · ${hd.roomType} · ${hd.checkIn} – ${hd.checkOut} · ${hd.nights}N`}
          </p>
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <Clock size={10} />
            {fmtDate(booking.createdAt)} · {fmtTime(booking.createdAt)}
          </div>
        </div>

        {/* Amount + actions */}
        <div className="flex items-center gap-4 sm:flex-col sm:items-end flex-shrink-0">
          <div className="text-right">
            <p className="text-base font-bold text-brand-700">{formatINR(booking.total)}</p>
            <p className="text-[10px] font-mono text-slate-400">{booking.id}</p>
          </div>
          <button
            onClick={onView}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-brand-600 border border-brand-200 rounded-lg hover:bg-brand-50 transition-colors flex-shrink-0"
          >
            View Details <ChevronRight size={11} />
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────

interface BookingsPageProps {
  bookings: Booking[]
  onBookingsLoaded?: (bookings: Booking[]) => void
}

export default function BookingsPage({
  bookings,
  onBookingsLoaded,
}: BookingsPageProps) {
  const [filter, setFilter] = useState<BookingFilter>('All')
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function loadBookings() {
      try {
        setLoading(true)

        const response = await api.bookings.getAll()

        if (!cancelled) onBookingsLoaded?.((response.data ?? []).map(mapBooking))
      } catch (error) {
        console.error('Failed to load bookings:', error)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadBookings()

    return () => {
      cancelled = true
    }
  }, [onBookingsLoaded])

  const displayed = useMemo(() => {
    switch (filter) {
      case 'Flight':    return bookings.filter(b => b.type === 'Flight')
      case 'Hotel':     return bookings.filter(b => b.type === 'Hotel')
      case 'Confirmed': return bookings.filter(b => b.status === 'Confirmed')
      case 'Cancelled': return bookings.filter(b => b.status === 'Cancelled')
      default:          return bookings
    }
  }, [bookings, filter])

  const filters: BookingFilter[] = ['All', 'Flight', 'Hotel', 'Confirmed', 'Cancelled']

  return (
    <div className="px-4 sm:px-5 lg:px-7 py-6 max-w-screen-2xl mx-auto space-y-5">

      {/* Page header */}
      <div className="flex items-start gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex-shrink-0">
          <CalendarCheck size={20} className="text-brand-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 leading-tight">Bookings</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Bookings stored securely in the TrustTravel database. All records are synthetic demo data.
          </p>
        </div>
      </div>

      {/* Summary cards */}
      <SummaryCards bookings={bookings} />

      {/* Filter tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        {filters.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={[
              'px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors',
              filter === f
                ? 'bg-brand-600 text-white border-brand-600'
                : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300',
            ].join(' ')}
          >
            {f}
            {f === 'All' && bookings.length > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 text-[9px] font-bold rounded-full bg-white/20">
                {bookings.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Booking list */}{loading ? (
  <div className="card">
    <div className="py-12 text-center text-sm text-slate-500">
      Loading bookings...
    </div>
  </div>
) : bookings.length === 0 ? (
        <div className="card">
          <EmptyState
            type="empty"
            title="No bookings yet"
            description="Search for flights or hotels and complete a demo booking. Your bookings will appear here during this session."
          />
        </div>
      ) : displayed.length === 0 ? (
        <div className="card">
          <EmptyState
            type="empty"
            title={`No ${filter.toLowerCase()} bookings`}
            description="No bookings match this filter. Try switching to All or a different category."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {displayed.map(b => (
            <BookingCard key={b.id} booking={b} onView={() => setSelectedBooking(b)} />
          ))}
        </div>
      )}

      <p className="text-[11px] text-slate-400 border-t border-slate-200 pt-3">
        TrustTravel booking records are stored in the configured database.
      </p>

      {/* Details drawer */}
      {selectedBooking && (
        <BookingDetailsDrawer
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
        />
      )}
    </div>
  )
}
