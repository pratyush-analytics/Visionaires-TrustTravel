import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  BadgeCheck,
  Blocks,
  CheckCircle2,
  CircleHelp,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { api } from '@/lib/api'
import type {
  BaggageApiRecord,
  BookingApiRecord,
  InsuranceClaimApiRecord,
  PrototypeCompensationRulesApiRecord,
  PrototypeEligibilityApiRecord,
  TravelEventApiRecord,
} from '@/lib/api'

const QUALIFYING_EVENTS = new Set(['FLIGHT_CANCELLED', 'FLIGHT_DELAYED', 'BAGGAGE_DELAYED'])
const NOT_AVAILABLE = 'Not available'

function formatDate(value: string | null | undefined): string {
  if (!value) return NOT_AVAILABLE
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function money(value: number, currency: string): string {
  return `${value.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${currency || NOT_AVAILABLE}`
}

function show(value: string | null | undefined): string {
  return value?.trim() || NOT_AVAILABLE
}

function humanize(value: string): string {
  return value.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

export default function InsurancePage() {
  const [bookings, setBookings] = useState<BookingApiRecord[]>([])
  const [baggage, setBaggage] = useState<BaggageApiRecord[]>([])
  const [rules, setRules] = useState<PrototypeCompensationRulesApiRecord | null>(null)
  const [selectedBookingId, setSelectedBookingId] = useState('')
  const [selectedEventId, setSelectedEventId] = useState('')
  const [events, setEvents] = useState<TravelEventApiRecord[]>([])
  const [claims, setClaims] = useState<InsuranceClaimApiRecord[]>([])
  const [evaluation, setEvaluation] = useState<PrototypeEligibilityApiRecord | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [bookingLoading, setBookingLoading] = useState(true)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [evaluationLoading, setEvaluationLoading] = useState(false)
  const [claimLoading, setClaimLoading] = useState(false)
  const [simulationLoading, setSimulationLoading] = useState(false)
  const [delayMinutes, setDelayMinutes] = useState('180')
  const recordLoadId = useRef(0)
  const simulationAttempt = useRef<{ fingerprint: string; key: string } | null>(null)

  const loadBaseData = useCallback(async () => {
    setBookingLoading(true)
    setError('')
    try {
      const [bookingResponse, baggageResponse, rulesResponse] = await Promise.all([
        api.bookings.getAll(),
        api.baggage.getAll(),
        api.insurance.rules(),
      ])
      if (!bookingResponse.data || !baggageResponse.data || !rulesResponse.data) {
        throw new Error('Required insurance records were not returned by the API.')
      }
      setBookings(bookingResponse.data)
      setBaggage(baggageResponse.data)
      setRules(rulesResponse.data)
      setSelectedBookingId((current) => bookingResponse.data?.some((booking) => booking.bookingId === current)
        ? current
        : bookingResponse.data?.[0]?.bookingId ?? '')
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load insurance records.')
    } finally {
      setBookingLoading(false)
    }
  }, [])

  useEffect(() => { void loadBaseData() }, [loadBaseData])

  const selectedBooking = bookings.find((booking) => booking.bookingId === selectedBookingId) ?? null
  const selectedBaggage = baggage.find((bag) => bag.bookingId === selectedBookingId) ?? null
  const selectedEvent = events.find((event) => event.eventId === selectedEventId) ?? null

  const loadBookingRecords = useCallback(async (bookingId: string) => {
    const loadId = ++recordLoadId.current
    if (!bookingId) {
      setDetailsLoading(false)
      setEvents([])
      setClaims([])
      setSelectedEventId('')
      return
    }
    setDetailsLoading(true)
    setError('')
    try {
      const [eventResponse, claimResponse] = await Promise.all([
        api.travelEvents.getAll({ entityType: 'BOOKING', entityId: bookingId }),
        api.insurance.claims(bookingId),
      ])
      if (loadId !== recordLoadId.current) return
      if (!eventResponse.data || !claimResponse.data) throw new Error('Booking event or claim history was not returned.')
      const directEvents = eventResponse.data.filter((event) => QUALIFYING_EVENTS.has(event.type))
      const baggageEvents = (selectedBaggage?.bookingId === bookingId ? selectedBaggage.events : [])
        .filter((event) => QUALIFYING_EVENTS.has(event.type))
        .map((event) => ({ ...event, bookingId: event.bookingId ?? bookingId }))
      const qualifyingEvents = [...directEvents, ...baggageEvents]
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      setEvents(qualifyingEvents)
      setClaims(claimResponse.data)
      setSelectedEventId((current) => qualifyingEvents.some((event) => event.eventId === current) ? current : '')
    } catch (loadError) {
      if (loadId !== recordLoadId.current) return
      setEvents([])
      setClaims([])
      setSelectedEventId('')
      setError(loadError instanceof Error ? loadError.message : 'Unable to load events and claim history.')
    } finally {
      if (loadId === recordLoadId.current) setDetailsLoading(false)
    }
  }, [selectedBaggage])

  useEffect(() => {
    if (!selectedBookingId) return
    void loadBookingRecords(selectedBookingId)
  }, [selectedBookingId, loadBookingRecords])

  useEffect(() => {
    let cancelled = false
    async function evaluate() {
      setEvaluation(null)
      if (!selectedBookingId || !selectedEventId) {
        setEvaluationLoading(false)
        return
      }
      setEvaluationLoading(true)
      try {
        const response = await api.insurance.evaluate({ bookingId: selectedBookingId, triggerEventId: selectedEventId })
        if (!response.data) throw new Error('Eligibility response was empty.')
        if (!cancelled) setEvaluation(response.data)
      } catch (evaluationError) {
        if (!cancelled) setError(evaluationError instanceof Error ? evaluationError.message : 'Unable to evaluate the selected event.')
      } finally {
        if (!cancelled) setEvaluationLoading(false)
      }
    }
    void evaluate()
    return () => { cancelled = true }
  }, [selectedBookingId, selectedEventId])

  const eligibleEvents = useMemo(() => events.filter((event) => QUALIFYING_EVENTS.has(event.type)), [events])
  const eventClaims = useMemo(() => new Map(claims.map((claim) => [claim.triggerEventId, claim])), [claims])

  async function createClaim() {
    if (!selectedBooking || !selectedEvent || !evaluation?.eligible || evaluation.existingClaim) return
    setClaimLoading(true)
    setError('')
    setNotice('')
    try {
      const response = await api.insurance.createClaim({ bookingId: selectedBooking.bookingId, triggerEventId: selectedEvent.eventId })
      const createdClaim = response.data
      if (!createdClaim) throw new Error('The backend did not return a claim record.')
      const refreshed = await api.insurance.claims(selectedBooking.bookingId)
      setClaims(refreshed.data ?? [createdClaim])
      setEvaluation((current) => current ? { ...current, existingClaim: createdClaim } : current)
      setNotice(response.duplicate ? 'This event already had a prototype claim. The existing record was returned.' : 'Prototype claim completed. No real payment was made.')
    } catch (claimError) {
      setError(claimError instanceof Error ? claimError.message : 'Prototype claim could not be created.')
    } finally {
      setClaimLoading(false)
    }
  }

  async function simulateFlightEvent(type: 'FLIGHT_CANCELLED' | 'FLIGHT_DELAYED') {
    if (!selectedBooking || selectedBooking.type !== 'FLIGHT') return
    const delay = Number(delayMinutes)
    if (type === 'FLIGHT_DELAYED' && (!Number.isInteger(delay) || delay < 1 || delay > 1440)) {
      setError('Enter a delay from 1 to 1,440 whole minutes for the prototype simulation.')
      return
    }
    const description = type === 'FLIGHT_CANCELLED' ? 'flight cancellation' : `${delay}-minute flight delay`
    if (!window.confirm(`Create a TrustTravel prototype ${description} event for ${selectedBooking.bookingId}? This records a simulated event only; it will not create a claim or transfer money.`)) return
    setSimulationLoading(true)
    setError('')
    setNotice('')
    try {
      const fingerprint = `${selectedBooking.bookingId}:${type}:${type === 'FLIGHT_DELAYED' ? delay : ''}`
      if (simulationAttempt.current?.fingerprint !== fingerprint) {
        simulationAttempt.current = { fingerprint, key: window.crypto.randomUUID() }
      }
      const idempotencyKey = simulationAttempt.current.key
      const response = await api.travelEvents.create(type === 'FLIGHT_CANCELLED'
        ? {
            type,
            entityType: 'BOOKING',
            entityId: selectedBooking.bookingId,
            idempotencyKey,
            payload: { source: 'TRUSTTRAVEL_PROTOTYPE_SIMULATION' },
          }
        : {
            type,
            entityType: 'BOOKING',
            entityId: selectedBooking.bookingId,
            idempotencyKey,
            payload: { source: 'TRUSTTRAVEL_PROTOTYPE_SIMULATION', delayMinutes: delay },
          })
      if (!response.data?.event) throw new Error('The simulation event was not returned by the backend.')
      simulationAttempt.current = null
      setNotice(response.duplicate
        ? `${humanize(type)} simulation already exists. The previously recorded event was returned.`
        : `${humanize(type)} simulation recorded. Review its eligibility before creating a claim.`)
      await loadBookingRecords(selectedBooking.bookingId)
      setSelectedEventId(response.data.event.eventId)
    } catch (simulationError) {
      setError(simulationError instanceof Error ? simulationError.message : 'The prototype event could not be recorded.')
    } finally {
      setSimulationLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1500px] space-y-6 p-5 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-600">Prototype compensation automation</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Insurance &amp; Smart Refund</h1>
          <p className="mt-1 text-sm text-slate-500">Evaluate persisted travel events against explicit TrustTravel prototype rules.</p>
        </div>
        <button type="button" onClick={() => void loadBaseData()} disabled={bookingLoading}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60">
          {bookingLoading ? <LoaderCircle size={16} className="animate-spin" /> : <RefreshCw size={16} />}
          {bookingLoading ? 'Loading…' : 'Reload records'}
        </button>
      </header>

      <div role="note" className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <TriangleAlert size={19} className="mt-0.5 shrink-0 text-amber-700" />
        <div><p className="font-semibold">TrustTravel Prototype Compensation Automation</p><p className="mt-1 text-xs leading-5">This is a rules demonstration, not an insurance policy or legal coverage determination. Prototype refund simulation — no real money is transferred.</p></div>
      </div>

      {error ? <InlineMessage tone="error" message={error} onDismiss={() => setError('')} /> : null}
      {notice ? <InlineMessage tone="success" message={notice} onDismiss={() => setNotice('')} /> : null}

      <section className="grid gap-5 xl:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.8fr)]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <label htmlFor="insurance-booking" className="block text-sm font-semibold text-slate-900">Select persisted booking</label>
            <select id="insurance-booking" value={selectedBookingId} disabled={bookingLoading || bookings.length === 0}
              onChange={(event) => { setSelectedBookingId(event.target.value); setSelectedEventId(''); setEvaluation(null); setNotice('') }}
              className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:bg-slate-50">
              {bookings.length === 0 ? <option value="">No persisted bookings available</option> : bookings.map((booking) => <option key={booking.bookingId} value={booking.bookingId}>{booking.bookingId} · {booking.type} · {booking.traveler.name}</option>)}
            </select>
            {bookingLoading ? <p className="mt-3 flex items-center gap-2 text-xs text-slate-500"><LoaderCircle size={14} className="animate-spin" />Loading bookings…</p> : null}
            {!bookingLoading && bookings.length === 0 ? <p className="mt-3 text-xs text-slate-500">No persisted bookings are available for evaluation.</p> : null}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2"><ShieldCheck size={18} className="text-brand-600" /><h2 className="text-base font-bold text-slate-900">TrustTravel Prototype Compensation Rules</h2></div>
            <p className="mt-1 text-xs text-slate-500">Configurable demonstration values. They are not legal or real insurance rates.</p>
            {rules ? <ul className="mt-4 space-y-3">
              <RuleItem title="FLIGHT_CANCELLED" detail={`Up to booking amount, capped at ${money(rules.flightCancellation.maximumCompensation, selectedBooking?.currency ?? 'INR')}.`} />
              <RuleItem title="BAGGAGE_DELAYED" detail={`Up to ${money(rules.baggageDelay.compensation, selectedBooking?.currency ?? 'INR')} for linked baggage.`} />
              <RuleItem title="FLIGHT_DELAYED" detail={`${money(rules.flightDelay.compensation, selectedBooking?.currency ?? 'INR')} when recorded delay is at least ${rules.flightDelay.minimumDelayMinutes} minutes.`} />
            </ul> : <p className="mt-3 text-sm text-slate-500">Prototype rules unavailable.</p>}
          </section>

          <section className="rounded-2xl border border-sky-200 bg-sky-50 p-5">
            <div className="flex items-center gap-2"><CircleHelp size={18} className="text-sky-700" /><h2 className="text-base font-bold text-sky-950">Prototype Simulation</h2></div>
            <p className="mt-1 text-xs leading-5 text-sky-900">Creates a simulated flight event through the existing travel-event and ledger services. It does not create a claim or refund; evaluate and submit those separately.</p>
            {selectedBooking?.type === 'FLIGHT' ? <>
              <button type="button" onClick={() => void simulateFlightEvent('FLIGHT_CANCELLED')} disabled={simulationLoading}
                className="mt-4 min-h-10 w-full rounded-lg border border-sky-300 bg-white px-3 text-sm font-semibold text-sky-900 hover:bg-sky-100 disabled:opacity-60">
                {simulationLoading ? 'Recording simulation…' : 'Simulate Flight Cancellation'}
              </button>
              <div className="mt-3 flex gap-2">
                <label htmlFor="simulation-delay" className="sr-only">Simulated delay in minutes</label>
                <input id="simulation-delay" type="number" min="1" max="1440" step="1" value={delayMinutes} onChange={(event) => setDelayMinutes(event.target.value)}
                  className="min-h-10 w-28 rounded-lg border border-sky-300 bg-white px-3 text-sm text-slate-800" />
                <button type="button" onClick={() => void simulateFlightEvent('FLIGHT_DELAYED')} disabled={simulationLoading}
                  className="min-h-10 flex-1 rounded-lg bg-sky-700 px-3 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60">Simulate Flight Delay</button>
              </div>
            </> : <p className="mt-3 rounded-lg border border-sky-200 bg-white/70 p-3 text-xs text-sky-900">Select a flight booking to use disruption simulation.</p>}
          </section>
        </div>

        <div className="min-w-0 space-y-5">
          {selectedBooking ? <BookingSummary booking={selectedBooking} /> : <EmptyCard title={bookingLoading ? 'Loading booking details…' : 'No persisted bookings available.'} />}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="text-lg font-bold text-slate-900">Qualifying Travel Events</h2><p className="mt-1 text-xs text-slate-500">Actual persisted booking and linked baggage events.</p></div>
              {detailsLoading ? <span className="inline-flex items-center gap-2 text-xs text-slate-500"><LoaderCircle size={14} className="animate-spin" />Refreshing</span> : null}
            </div>
            {eligibleEvents.length === 0 && !detailsLoading ? <p className="mt-4 rounded-lg bg-slate-50 px-4 py-5 text-sm text-slate-500">No supported qualifying event recorded for this booking.</p> : null}
            <ul className="mt-4 space-y-2">
              {eligibleEvents.map((event) => {
                const claim = eventClaims.get(event.eventId)
                const selected = event.eventId === selectedEventId
                return <li key={event.eventId}>
                  <button type="button" onClick={() => { setSelectedEventId(event.eventId); setNotice('') }}
                    className={`w-full rounded-xl border p-4 text-left transition ${selected ? 'border-brand-300 bg-brand-50/60 ring-2 ring-brand-100' : 'border-slate-200 hover:bg-slate-50'}`}>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <span className="min-w-0"><span className="block text-sm font-semibold text-slate-900">{humanize(event.type)}</span><span className="mt-1 block truncate font-mono text-[11px] text-slate-500">{event.eventId} · {event.entityType} · {event.entityId}</span></span>
                      <span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-bold ${claim ? 'bg-emerald-100 text-emerald-800' : selected && evaluation ? evaluation.eligible ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-600'}`}>
                        {claim ? claim.status : selected && evaluation ? evaluation.status : selected && evaluationLoading ? 'EVALUATING' : 'SELECT TO EVALUATE'}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500"><span>{formatDate(event.timestamp)}</span><span>Ledger: {event.transactionStatus}</span><span className="max-w-full truncate font-mono" title={event.blockchainHash}>Hash: {show(event.blockchainHash)}</span></div>
                  </button>
                </li>
              })}
            </ul>
            {selectedBaggage ? <p className="mt-3 text-[11px] text-slate-500">Linked baggage {selectedBaggage.tagId} · current status {humanize(selectedBaggage.status)}</p> : null}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div><h2 className="text-lg font-bold text-slate-900">Eligibility &amp; Prototype Claim</h2><p className="mt-1 text-xs text-slate-500">The backend validates ownership, event type, rules, and duplicate claims.</p></div>
              {evaluationLoading ? <span className="inline-flex items-center gap-2 text-xs text-slate-500"><LoaderCircle size={14} className="animate-spin" />Evaluating</span> : null}
            </div>
            {!selectedEvent ? <p className="mt-4 rounded-lg bg-slate-50 px-4 py-4 text-sm text-slate-600">{eligibleEvents.length ? 'Select a recorded qualifying event to evaluate eligibility.' : 'Not eligible because no supported qualifying event exists.'}</p> : null}
            {selectedEvent && evaluation ? <div className={`mt-4 rounded-xl border p-4 ${evaluation.eligible ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'}`}>
              <div className="flex items-start gap-3"><div className={`mt-0.5 rounded-full p-1.5 ${evaluation.eligible ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{evaluation.eligible ? <BadgeCheck size={17} /> : <AlertCircle size={17} />}</div>
                <div className="min-w-0 flex-1"><p className={`text-sm font-bold ${evaluation.eligible ? 'text-emerald-900' : 'text-rose-900'}`}>{evaluation.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE'}</p><p className="mt-1 text-sm text-slate-700">{evaluation.reason}</p>{evaluation.eligible && evaluation.compensationAmount !== null ? <p className="mt-2 text-base font-bold text-slate-900">Prototype amount: {money(evaluation.compensationAmount, evaluation.currency)}</p> : null}
                  {evaluation.existingClaim ? <p className="mt-2 text-xs font-semibold text-emerald-800">A claim already exists for this event: {evaluation.existingClaim.claimId} · {evaluation.existingClaim.status}</p> : null}
                </div>
              </div>
            </div> : null}
            {selectedEvent && evaluation?.eligible && !evaluation.existingClaim ? <button type="button" onClick={() => void createClaim()} disabled={claimLoading || evaluationLoading}
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60">
              {claimLoading ? <LoaderCircle size={16} className="animate-spin" /> : <ShieldCheck size={16} />}{claimLoading ? 'Processing prototype claim…' : 'Create Prototype Claim'}
            </button> : null}
          </section>

          <ClaimHistory claims={claims} selectedEvent={selectedEvent} />
        </div>
      </section>
    </div>
  )
}

function BookingSummary({ booking }: { booking: BookingApiRecord }) {
  const fields = [
    ['Booking ID', booking.bookingId], ['PNR', booking.pnr], ['Traveler', booking.traveler.name],
    ['Public Traveler ID', booking.traveler.travelerId], ['Type', booking.type], ['Provider', booking.provider],
    ['Origin', booking.origin], ['Destination', booking.destination], ['Travel date', booking.travelDate],
    ['Amount', money(booking.amount, booking.currency)], ['Status', booking.status], ['Booking blockchain hash', booking.blockchainHash],
  ] as const
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <h2 className="text-lg font-bold text-slate-900">Booking Summary</h2><p className="mt-1 text-xs text-slate-500">Persisted booking and its public traveler association.</p>
    <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{fields.map(([label, value]) => <div key={label} className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-medium text-slate-800" title={value ?? undefined}>{show(value)}</p></div>)}</div>
  </section>
}

function ClaimHistory({ claims, selectedEvent }: { claims: InsuranceClaimApiRecord[]; selectedEvent: TravelEventApiRecord | null }) {
  const visibleClaims = selectedEvent ? claims.filter((claim) => claim.triggerEventId === selectedEvent.eventId) : claims
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex items-center gap-2"><Blocks size={18} className="text-brand-600" /><h2 className="text-lg font-bold text-slate-900">Prototype Claim History</h2></div>
    {visibleClaims.length === 0 ? <p className="mt-4 rounded-lg bg-slate-50 px-4 py-5 text-sm text-slate-500">No prototype claims recorded for this booking.</p> : <div className="mt-4 space-y-4">{visibleClaims.map((claim) => <article key={claim.claimId} className="rounded-xl border border-slate-200 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div><p className="font-mono text-sm font-bold text-slate-900">{claim.claimId}</p><p className="mt-1 text-xs text-slate-500">{humanize(claim.triggerType)} · {formatDate(claim.createdAt)}</p></div><span className="w-fit rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800">{claim.status}</span></div>
      <p className="mt-3 text-base font-bold text-slate-900">{money(claim.compensationAmount, claim.currency)} <span className="text-xs font-normal text-slate-500">prototype amount</span></p>
      <AutomationTimeline claim={claim} />
    </article>)}</div>}
  </section>
}

function AutomationTimeline({ claim }: { claim: InsuranceClaimApiRecord }) {
  const steps = [
    { label: 'Verified event', reference: claim.triggerEvent.blockchainHash },
    { label: 'Eligibility checked', reference: null },
    { label: 'Claim created · blockchain record', reference: claim.claimCreatedHash },
    { label: 'Compensation calculated', reference: null },
    { label: 'Refund initiated · blockchain record', reference: claim.refundInitiatedHash },
    { label: 'Refund simulation completed · blockchain record', reference: claim.refundCompletedHash },
  ]
  return <ol className="mt-4 space-y-0">{steps.map((step, index) => <li key={step.label} className="relative flex gap-3 pb-3 last:pb-0">
    <div className="flex flex-col items-center"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><CheckCircle2 size={14} /></span>{index < steps.length - 1 ? <span className="mt-1 h-full min-h-3 w-px bg-slate-200" /> : null}</div>
    <div className="min-w-0 flex-1 pb-1"><p className="text-xs font-semibold text-slate-700">{step.label}</p>{step.reference ? <p className="mt-0.5 break-all font-mono text-[10px] text-slate-500">{step.reference}</p> : null}</div>
  </li>)}</ol>
}

function RuleItem({ title, detail }: { title: string; detail: string }) {
  return <li className="border-l-2 border-brand-300 pl-3"><p className="text-xs font-bold text-slate-800">{title}</p><p className="mt-0.5 text-xs leading-5 text-slate-600">{detail}</p></li>
}

function InlineMessage({ tone, message, onDismiss }: { tone: 'error' | 'success'; message: string; onDismiss: () => void }) {
  const error = tone === 'error'
  return <div role={error ? 'alert' : 'status'} className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-sm ${error ? 'border-rose-200 bg-rose-50 text-rose-900' : 'border-emerald-200 bg-emerald-50 text-emerald-900'}`}>
    <span className="flex min-w-0 items-start gap-2"><AlertCircle size={16} className="mt-0.5 shrink-0" />{message}</span><button type="button" onClick={onDismiss} className="shrink-0 text-xs font-semibold underline">Dismiss</button>
  </div>
}

function EmptyCard({ title }: { title: string }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">{title}</section>
}
