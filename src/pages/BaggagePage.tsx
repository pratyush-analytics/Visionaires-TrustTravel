import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Check,
  Circle,
  Clock3,
  Luggage,
  PackageCheck,
  Plane,
  ShieldCheck,
} from 'lucide-react'
import { api } from '@/lib/api'
import type {
  BaggageApiRecord,
  BaggageEventType,
  BaggageStatus,
  BookingApiRecord,
  TravelEventApiRecord,
} from '@/lib/api'

const STATUS_ORDER: BaggageStatus[] = [
  'CHECKED_IN',
  'SECURITY_SCREENING',
  'LOADED',
  'IN_TRANSIT',
  'ARRIVED',
  'DELIVERED',
]

const STATUS_LABEL: Record<BaggageStatus, string> = {
  CHECKED_IN: 'Checked In',
  SECURITY_SCREENING: 'Security Screening',
  LOADED: 'Loaded',
  IN_TRANSIT: 'In Transit',
  ARRIVED: 'Arrived',
  DELIVERED: 'Delivered',
  DELAYED: 'Delayed',
}

const EVENT_ACTIONS: Partial<Record<BaggageStatus, { type: BaggageEventType; label: string }>> = {
  CHECKED_IN: { type: 'BAGGAGE_CHECKED_IN', label: 'Resume at Check-in' },
  SECURITY_SCREENING: { type: 'BAGGAGE_SECURITY_SCREENING', label: 'Send to Security Screening' },
  LOADED: { type: 'BAGGAGE_LOADED', label: 'Mark Loaded' },
  IN_TRANSIT: { type: 'BAGGAGE_IN_TRANSIT', label: 'Mark In Transit' },
  ARRIVED: { type: 'BAGGAGE_ARRIVED', label: 'Mark Arrived' },
  DELIVERED: { type: 'BAGGAGE_DELIVERED', label: 'Mark Delivered' },
  DELAYED: { type: 'BAGGAGE_DELAYED', label: 'Report Delay' },
}

function formatTimestamp(timestamp: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp))
}

function eventLabel(eventType: string): string {
  return eventType
    .replace(/^BAGGAGE_/, '')
    .split('_')
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(' ')
}

function bookingRoute(booking: BookingApiRecord): string {
  const origin = booking.origin ?? 'Origin unavailable'
  const destination = booking.destination ?? 'Destination unavailable'
  return `${origin} → ${destination}`
}

export default function BaggagePage() {
  const [bookings, setBookings] = useState<BookingApiRecord[]>([])
  const [baggageItems, setBaggageItems] = useState<BaggageApiRecord[]>([])
  const [selectedBookingId, setSelectedBookingId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let cancelled = false
    async function loadData() {
      try {
        setLoading(true)
        const [bookingResponse, baggageResponse] = await Promise.all([
          api.bookings.getAll(),
          api.baggage.getAll(),
        ])
        if (!cancelled) {
          const flightBookings = (bookingResponse.data ?? []).filter(
            (booking) => booking.type === 'FLIGHT' && booking.status !== 'CANCELLED',
          )
          setBookings(flightBookings)
          setBaggageItems(baggageResponse.data ?? [])
          setSelectedBookingId((current) =>
            flightBookings.some((booking) => booking.bookingId === current)
              ? current
              : flightBookings[0]?.bookingId ?? '',
          )
          setLoadError('')
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : 'Could not load persisted flight bookings.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void loadData()
    return () => { cancelled = true }
  }, [])

  const selectedBooking = bookings.find((booking) => booking.bookingId === selectedBookingId)
  const baggage = baggageItems.find((item) => item.bookingId === selectedBookingId)
  const events = useMemo(
    () => [...(baggage?.events ?? [])].sort((a, b) =>
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    ),
    [baggage],
  )

  async function initializeBaggage() {
    if (!selectedBooking) return
    setSaving(true)
    setActionError('')
    setNotice('')
    try {
      const response = await api.baggage.create({ bookingId: selectedBooking.bookingId })
      if (!response.data) throw new Error('The API did not return a baggage record.')
      setBaggageItems((current) => [response.data!, ...current])
      setNotice('Demo tracking record and verified check-in event saved.')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not create the baggage tracking record.')
    } finally {
      setSaving(false)
    }
  }

  async function recordEvent(type: BaggageEventType) {
    if (!baggage) return
    setSaving(true)
    setActionError('')
    setNotice('')
    try {
      const response = await api.travelEvents.create({
        type,
        entityType: 'BAGGAGE',
        entityId: baggage.tagId,
        payload: type === 'BAGGAGE_DELAYED' ? { description: 'Reported in prototype event simulation.' } : {},
      })
      if (!response.data?.baggage) throw new Error('The API did not confirm the baggage update.')
      const updated = response.data.baggage
      setBaggageItems((current) => current.map((item) => item.tagId === updated.tagId ? updated : item))
      setNotice(`${STATUS_LABEL[updated.status]} event saved and linked to the ledger.`)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not record the baggage event.')
    } finally {
      setSaving(false)
    }
  }

  const resumeIndex = baggage?.resumeStatus ? STATUS_ORDER.indexOf(baggage.resumeStatus) : -1
  const currentIndex = baggage?.status === 'DELAYED'
    ? resumeIndex
    : baggage ? STATUS_ORDER.indexOf(baggage.status) : -1
  const allowedOperationalStatus = baggage?.status === 'DELAYED'
    ? baggage.resumeStatus
    : currentIndex >= 0 ? NEXT_STATUS(currentIndex) : null
  const delayedCanBeReported = !!baggage
    && baggage.status !== 'DELAYED'
    && ['CHECKED_IN', 'SECURITY_SCREENING', 'LOADED', 'IN_TRANSIT'].includes(baggage.status)

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-600">Travel operations</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Baggage Tracking</h1>
          <p className="mt-1 text-sm text-slate-500">Follow baggage checkpoints attached to persisted flight bookings.</p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
          <AlertCircle size={14} /> Prototype Travel Event Simulation
        </span>
      </header>

      <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
        Tracking IDs and checkpoints are generated by TrustTravel for this prototype. They do not represent live airline or airport baggage data.
      </div>

      {loadError && <ErrorBanner message={loadError} />}
      {actionError && <ErrorBanner message={actionError} />}
      {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Select a persisted flight booking</h2>
            <p className="mt-1 text-sm text-slate-500">Traveler and route details come from the booking API.</p>
          </div>
          <select
            aria-label="Flight booking"
            value={selectedBookingId}
            disabled={loading || bookings.length === 0}
            onChange={(event) => { setSelectedBookingId(event.target.value); setActionError(''); setNotice('') }}
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 sm:max-w-lg"
          >
            {bookings.length === 0 && <option value="">{loading ? 'Loading flight bookings…' : 'No persisted flight bookings found'}</option>}
            {bookings.map((booking) => (
              <option key={booking.bookingId} value={booking.bookingId}>
                {booking.bookingId} · {booking.traveler.name} · {bookingRoute(booking)}
              </option>
            ))}
          </select>
        </div>
      </section>

      {selectedBooking && (
        <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.85fr)]">
          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Plane size={16} className="text-brand-600" /> Booking and traveler
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Summary label="Traveler" value={selectedBooking.traveler.name} detail={selectedBooking.travelerId} />
                <Summary label="Booking ID" value={selectedBooking.bookingId} detail={`PNR ${selectedBooking.pnr}`} />
                <Summary label="Route" value={bookingRoute(selectedBooking)} detail={selectedBooking.provider} />
                <Summary label="Travel date" value={selectedBooking.travelDate ?? 'Not provided'} detail={selectedBooking.status} />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-brand-50 p-3 text-brand-700"><Luggage size={22} /></div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">TrustTravel Demo Tracking ID</p>
                    {baggage ? <p className="mt-1 font-mono text-lg font-semibold text-slate-900">{baggage.tagId}</p> : <p className="mt-1 text-sm text-slate-500">No tracking record for this booking yet.</p>}
                  </div>
                </div>
                {baggage ? (
                  <div className={`inline-flex w-fit items-center rounded-full px-3 py-1.5 text-xs font-bold ${baggage.status === 'DELAYED' ? 'bg-amber-100 text-amber-800' : 'bg-brand-50 text-brand-800'}`}>
                    {STATUS_LABEL[baggage.status].toUpperCase()}
                  </div>
                ) : (
                  <button type="button" onClick={() => void initializeBaggage()} disabled={saving} className="btn-primary min-h-10 disabled:opacity-50">
                    {saving ? 'Saving…' : 'Create demo tracking ID'}
                  </button>
                )}
              </div>
              {baggage && <p className="mt-4 flex items-center gap-2 text-xs text-slate-500"><Clock3 size={14} /> Last updated {formatTimestamp(baggage.updatedAt)}</p>}
            </div>

            {baggage && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-semibold text-slate-900">Status timeline</h2>
                <ol className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 xl:grid-cols-6">
                  {STATUS_ORDER.map((status, index) => {
                    const completed = baggage.status === 'DELAYED' ? index <= resumeIndex : index < currentIndex
                    const current = baggage.status === status
                    return (
                      <li key={status} className="flex items-start gap-2">
                        <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${completed ? 'bg-emerald-100 text-emerald-700' : current ? 'bg-brand-600 text-white ring-4 ring-brand-100' : 'bg-slate-100 text-slate-400'}`}>
                          {completed ? <Check size={14} /> : current ? <Circle size={8} fill="currentColor" /> : <Circle size={9} />}
                        </span>
                        <span className={`text-xs leading-5 ${current ? 'font-semibold text-brand-800' : completed ? 'text-emerald-800' : 'text-slate-400'}`}>{STATUS_LABEL[status]}</span>
                      </li>
                    )
                  })}
                </ol>
                {baggage.status === 'DELAYED' && (
                  <div className="mt-5 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">
                    <AlertCircle size={16} /> Delayed · resume point: {baggage.resumeStatus ? STATUS_LABEL[baggage.resumeStatus] : 'unavailable'}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900">Prototype event controls</h2>
              <p className="mt-1 text-xs leading-5 text-slate-500">Each accepted action changes the saved status and creates a ledger-linked travel event.</p>
              {!baggage ? (
                <p className="mt-4 rounded-lg bg-slate-50 px-3 py-3 text-sm text-slate-500">Create a demo tracking ID to enable checkpoint actions.</p>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2">
                  {allowedOperationalStatus && EVENT_ACTIONS[allowedOperationalStatus] && (
                    <button type="button" disabled={saving} onClick={() => void recordEvent(EVENT_ACTIONS[allowedOperationalStatus]!.type)} className="btn-primary min-h-10 disabled:opacity-50">
                      {saving ? 'Saving…' : EVENT_ACTIONS[allowedOperationalStatus]!.label}
                    </button>
                  )}
                  {delayedCanBeReported && EVENT_ACTIONS.DELAYED && (
                    <button type="button" disabled={saving} onClick={() => void recordEvent(EVENT_ACTIONS.DELAYED!.type)} className="min-h-10 rounded-lg border border-amber-300 bg-amber-50 px-4 text-sm font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50">
                      Report Delay
                    </button>
                  )}
                  {baggage.status === 'DELIVERED' && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Delivery complete. No further checkpoint is available.</p>}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-slate-900">Verified event history</h2>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><ShieldCheck size={14} /> Ledger linked</span>
              </div>
              {!baggage ? (
                <p className="mt-4 text-sm text-slate-500">No event history until a tracking record is created.</p>
              ) : events.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">No persisted events returned for this tracking ID.</p>
              ) : (
                <ol className="mt-4 space-y-4">
                  {events.map((event) => <EventHistoryItem key={event.eventId} event={event} />)}
                </ol>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

function NEXT_STATUS(index: number): BaggageStatus | null {
  return STATUS_ORDER[index + 1] ?? null
}

function Summary({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="min-w-0 rounded-lg bg-slate-50 px-3 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold text-slate-900" title={value}>{value}</p>
      <p className="mt-0.5 truncate text-xs text-slate-500" title={detail}>{detail}</p>
    </div>
  )
}

function EventHistoryItem({ event }: { event: TravelEventApiRecord }) {
  const status = event.payload.currentStatus
  return (
    <li className="relative border-l border-slate-200 pl-4 last:border-transparent">
      <span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-4 ring-white" />
      <div className="flex flex-wrap items-center justify-between gap-1">
        <p className="text-sm font-semibold text-slate-800">{eventLabel(event.type)}{status ? ` · ${STATUS_LABEL[status]}` : ''}</p>
        <time className="text-[11px] text-slate-500">{formatTimestamp(event.timestamp)}</time>
      </div>
      {event.payload.description && <p className="mt-1 text-xs text-slate-500">{event.payload.description}</p>}
      <div className={`mt-2 flex items-center gap-1.5 text-[11px] font-medium ${event.transactionStatus === 'CONFIRMED' ? 'text-emerald-700' : 'text-amber-700'}`}>
        <PackageCheck size={13} /> Blockchain transaction {event.transactionStatus.toLowerCase()}
      </div>
      <p className="mt-1 break-all font-mono text-[10px] text-slate-500" title={event.blockchainHash}>Hash {event.blockchainHash}</p>
      <p className="mt-1 inline-flex items-center gap-1 text-[10px] text-slate-400">{event.payload.previousStatus ? `${STATUS_LABEL[event.payload.previousStatus]} ` : 'Initial status '}<ArrowRight size={10} /> {status ? STATUS_LABEL[status] : eventLabel(event.type)}</p>
    </li>
  )
}

function ErrorBanner({ message }: { message: string }) {
  return <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><AlertCircle size={16} className="mt-0.5 shrink-0" />{message}</div>
}
