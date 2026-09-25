import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Fingerprint,
  LoaderCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { api } from '@/lib/api'
import type {
  BaggageApiRecord,
  BlockchainTransactionRecord,
  BookingApiRecord,
  TravelerApiRecord,
} from '@/lib/api'
import { mapTravelerApiRecord } from '@/lib/traveler-data'

interface DigitalIdentityPageProps {
  onViewTrustRecords: (transactionIds: string[]) => void
}

interface SupportingRecords {
  bookings: BookingApiRecord[]
  baggage: BaggageApiRecord[]
  transactions: BlockchainTransactionRecord[]
}

const unavailable = 'Not available'

function valueOrUnavailable(value: string | null | undefined): string {
  return value?.trim() || unavailable
}

function formatDate(value: string | null | undefined): string {
  if (!value) return unavailable
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

function formatAmount(amount: number, currency: string): string {
  if (!Number.isFinite(amount)) return unavailable
  return `${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${valueOrUnavailable(currency)}`
}

function verificationLabel(status: TravelerApiRecord['verificationStatus']): string {
  if (status === 'VERIFIED') return 'VERIFIED'
  if (status === 'REJECTED') return 'VERIFICATION REJECTED'
  return 'PENDING VERIFICATION'
}

function statusTone(status: TravelerApiRecord['verificationStatus']): string {
  if (status === 'VERIFIED') return 'border-emerald-200 bg-emerald-50 text-emerald-800'
  if (status === 'REJECTED') return 'border-rose-200 bg-rose-50 text-rose-800'
  return 'border-amber-200 bg-amber-50 text-amber-800'
}

function tripStatusLabel(status: TravelerApiRecord['travelStatus']): string {
  return status.replace(/_/g, ' ')
}

export default function DigitalIdentityPage({ onViewTrustRecords }: DigitalIdentityPageProps) {
  const [travelers, setTravelers] = useState<TravelerApiRecord[]>([])
  const [selectedTravelerId, setSelectedTravelerId] = useState('')
  const [supporting, setSupporting] = useState<SupportingRecords>({ bookings: [], baggage: [], transactions: [] })
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [supportError, setSupportError] = useState('')
  const [supportLoading, setSupportLoading] = useState(false)

  const loadTravelers = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const response = await api.travelers.getAll()
      if (!response.data) throw new Error('Traveler records were not returned.')
      setTravelers(response.data)
      setSelectedTravelerId((current) => response.data?.some((traveler) => traveler.travelerId === current)
        ? current
        : response.data?.[0]?.travelerId ?? '')
      setHasLoaded(true)
    } catch {
      setLoadError('Unable to load traveler identity records.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadTravelers() }, [loadTravelers])

  useEffect(() => {
    let cancelled = false
    async function loadRelatedRecords() {
      if (!selectedTravelerId) {
        setSupporting({ bookings: [], baggage: [], transactions: [] })
        setSupportLoading(false)
        return
      }
      setSupportError('')
      setSupportLoading(true)
      try {
        const [bookingResponse, baggageResponse, transactionResponse] = await Promise.all([
          api.bookings.getAll(),
          api.baggage.getAll(),
          api.blockchain.transactions(100),
        ])
        if (!bookingResponse.data || !baggageResponse.data || !transactionResponse.data) {
          throw new Error('Some travel records were not returned.')
        }
        if (!cancelled) {
          setSupporting({
            bookings: bookingResponse.data.filter((booking) => booking.travelerId === selectedTravelerId),
            baggage: baggageResponse.data.filter((bag) => bag.travelerId === selectedTravelerId),
            transactions: transactionResponse.data,
          })
        }
      } catch {
        if (!cancelled) {
          setSupporting({ bookings: [], baggage: [], transactions: [] })
          setSupportError('Travel history and linked ledger activity could not be loaded.')
        }
      } finally {
        if (!cancelled) setSupportLoading(false)
      }
    }
    void loadRelatedRecords()
    return () => { cancelled = true }
  }, [selectedTravelerId])

  const filteredTravelers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    if (!query) return travelers
    return travelers.filter((traveler) => [traveler.name, traveler.travelerId, traveler.email]
      .some((value) => value.toLocaleLowerCase().includes(query)))
  }, [travelers, search])

  const selectedTraveler = travelers.find((traveler) => traveler.travelerId === selectedTravelerId) ?? null
  const mappedTraveler = selectedTraveler ? mapTravelerApiRecord(selectedTraveler) : null
  const travelerBookings = supporting.bookings
  const relatedTransactions = useMemo(() => {
    const bookingIds = new Set(travelerBookings.map((booking) => booking.bookingId))
    const baggageIds = new Set(supporting.baggage.map((bag) => bag.tagId))
    return supporting.transactions.filter((transaction) =>
      (transaction.entityType === 'BOOKING' && bookingIds.has(transaction.entityId))
      || (transaction.entityType === 'BAGGAGE' && baggageIds.has(transaction.entityId)))
  }, [travelerBookings, supporting.baggage, supporting.transactions])

  const flightBookings = travelerBookings.filter((booking) => booking.type === 'FLIGHT')
  const hotelBookings = travelerBookings.filter((booking) => booking.type === 'HOTEL')

  return (
    <div className="mx-auto max-w-[1500px] space-y-6 p-5 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-600">Traveler profile</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Digital Identity + Trust Profile</h1>
          <p className="mt-1 text-sm text-slate-500">A view of traveler details and activity recorded by TrustTravel.</p>
        </div>
        <button type="button" onClick={() => void loadTravelers()} disabled={loading}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60">
          {loading ? <LoaderCircle size={16} className="animate-spin" /> : <RefreshCw size={16} />}
          {loading ? 'Loading…' : 'Reload records'}
        </button>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(250px,0.8fr)_minmax(0,2fr)]">
        <aside className="h-fit overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-4">
            <h2 className="text-sm font-semibold text-slate-900">Select traveler</h2>
            <label className="relative mt-3 block">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, ID, or email" aria-label="Search travelers"
                className="min-h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
            </label>
          </div>
          {loading && !hasLoaded ? <div className="flex items-center gap-2 p-5 text-sm text-slate-500"><LoaderCircle size={16} className="animate-spin" />Loading traveler records…</div> : null}
          {loadError ? <div role="alert" className="p-4 text-sm text-rose-700"><p>{loadError}</p><button type="button" onClick={() => void loadTravelers()} className="mt-2 font-semibold underline">Retry</button></div> : null}
          {hasLoaded && !loadError && travelers.length === 0 ? <p className="p-5 text-sm text-slate-500">No traveler identity records available.</p> : null}
          {hasLoaded && travelers.length > 0 && filteredTravelers.length === 0 ? <p className="p-5 text-sm text-slate-500">No travelers match that search.</p> : null}
          <ul className="max-h-[34rem] divide-y divide-slate-100 overflow-y-auto">
            {filteredTravelers.map((traveler) => (
              <li key={traveler.travelerId}>
                <button type="button" onClick={() => setSelectedTravelerId(traveler.travelerId)}
                  aria-current={selectedTravelerId === traveler.travelerId ? 'true' : undefined}
                  className={`w-full px-4 py-3 text-left transition hover:bg-slate-50 ${selectedTravelerId === traveler.travelerId ? 'bg-brand-50/70 ring-inset ring-2 ring-brand-200' : ''}`}>
                  <span className="block truncate text-sm font-semibold text-slate-900">{traveler.name}</span>
                  <span className="mt-0.5 block truncate font-mono text-[11px] text-slate-500">{traveler.travelerId}</span>
                  <span className="mt-0.5 block truncate text-xs text-slate-500">{traveler.email}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <div className="min-w-0 space-y-5">
          {!loading && !loadError && !selectedTraveler ? (
            <EmptyCard title="No traveler identity records available." />
          ) : null}
          {selectedTraveler && mappedTraveler ? (
            <>
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-5 text-white sm:p-7">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-4">
                      <div className="rounded-xl bg-white/10 p-3"><Fingerprint size={25} /></div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-300">TrustTravel Identity</p>
                        <h2 className="mt-1 truncate text-xl font-bold sm:text-2xl">{mappedTraveler.name}</h2>
                        <p className="mt-1 break-all font-mono text-sm text-slate-300">{mappedTraveler.travelerId}</p>
                      </div>
                    </div>
                    <span className={`inline-flex w-fit shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold ${statusTone(selectedTraveler.verificationStatus)}`}>
                      {selectedTraveler.verificationStatus === 'VERIFIED' ? <BadgeCheck size={15} /> : <ShieldCheck size={15} />}
                      {verificationLabel(selectedTraveler.verificationStatus)}
                    </span>
                  </div>
                </div>
                <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
                  <Field label="Email" value={valueOrUnavailable(mappedTraveler.email)} />
                  <Field label="Phone" value={valueOrUnavailable(mappedTraveler.phone)} />
                  <Field label="Nationality" value={valueOrUnavailable(mappedTraveler.nationality)} />
                  <Field label="Date of birth" value={mappedTraveler.dob ? formatDate(mappedTraveler.dob) : unavailable} />
                  <Field label="Travel status" value={tripStatusLabel(selectedTraveler.travelStatus)} />
                  <Field label="Trust score" value={Number.isFinite(selectedTraveler.trustScore) ? String(selectedTraveler.trustScore) : unavailable} />
                </div>
                <div className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                  <span className="inline-flex items-center gap-2"><UserRound size={14} /> TrustTravel prototype verification state: {verificationLabel(selectedTraveler.verificationStatus)}</span>
                  <span>Prototype digital identity record — not a government-issued identity.</span>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div><h2 className="text-lg font-bold text-slate-900">Traveler Trust Profile</h2><p className="text-xs text-slate-500">Metrics from the selected TrustTravel traveler record.</p></div>
                  <p className="text-xs text-slate-500">Trust score shown from the TrustTravel traveler record.</p>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
                  <Metric label="Trust score" value={Number.isFinite(selectedTraveler.trustScore) ? String(selectedTraveler.trustScore) : unavailable} />
                  <Metric label="Verification" value={verificationLabel(selectedTraveler.verificationStatus)} />
                  <Metric label="Total trips" value={numberOrUnavailable(selectedTraveler.totalTrips)} />
                  <Metric label="Completed trips" value={numberOrUnavailable(selectedTraveler.completedTrips)} />
                  <Metric label="Cancelled trips" value={numberOrUnavailable(selectedTraveler.cancelledTrips)} />
                  <Metric label="Current travel status" value={tripStatusLabel(selectedTraveler.travelStatus)} />
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div><h2 className="text-lg font-bold text-slate-900">Travel history</h2><p className="mt-1 text-xs text-slate-500">Bookings associated by public traveler ID.</p></div>
                  <CalendarDays size={19} className="shrink-0 text-slate-400" />
                </div>
                {supportError ? <InlineWarning message={supportError} /> : null}
                {supportLoading ? <p className="mt-4 flex items-center gap-2 rounded-lg bg-slate-50 px-4 py-5 text-sm text-slate-500"><LoaderCircle size={15} className="animate-spin" />Loading travel records…</p> : null}
                {!supportLoading && !supportError && travelerBookings.length === 0 ? <p className="mt-4 rounded-lg bg-slate-50 px-4 py-5 text-sm text-slate-500">No travel history recorded for this traveler.</p> : null}
                {flightBookings.length > 0 ? <BookingGroup title="Flight bookings" bookings={flightBookings} /> : null}
                {hotelBookings.length > 0 ? <BookingGroup title="Hotel bookings" bookings={hotelBookings} /> : null}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div><h2 className="text-lg font-bold text-slate-900">Verified Travel Activity</h2><p className="mt-1 text-xs text-slate-500">Blockchain-backed records linked to this traveler’s bookings and baggage, when recorded.</p></div>
                  <button type="button" onClick={() => onViewTrustRecords(relatedTransactions.map((transaction) => transaction.transactionId))}
                    className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">
                    View Trust Records <ArrowUpRight size={15} />
                  </button>
                </div>
                {supportError ? <InlineWarning message={supportError} /> : null}
                {supportLoading ? <p className="mt-4 flex items-center gap-2 rounded-lg bg-slate-50 px-4 py-5 text-sm text-slate-500"><LoaderCircle size={15} className="animate-spin" />Loading linked activity…</p> : null}
                {!supportLoading && !supportError && relatedTransactions.length === 0 ? <p className="mt-4 rounded-lg bg-slate-50 px-4 py-5 text-sm text-slate-500">No linked blockchain travel activity is recorded for this traveler.</p> : null}
                {relatedTransactions.length > 0 ? <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-100">
                  {relatedTransactions.map((transaction) => <li key={transaction.transactionId} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0"><p className="flex items-center gap-2 text-sm font-semibold text-slate-800"><CheckCircle2 size={15} className="shrink-0 text-emerald-600" />{transaction.type.replace(/_/g, ' ')}</p><p className="mt-1 truncate font-mono text-[11px] text-slate-500">{transaction.entityType} · {transaction.entityId}</p></div>
                    <div className="shrink-0 text-xs text-slate-500">{formatDate(transaction.createdAt)} · {transaction.status}</div>
                  </li>)}
                </ul> : null}
              </section>

              <details className="group rounded-2xl border border-slate-200 bg-white shadow-sm">
                <summary className="cursor-pointer list-none px-5 py-4 text-sm font-semibold text-slate-800 marker:hidden">Identity details <span className="ml-1 text-xs font-normal text-slate-500">Expand record fields</span></summary>
                <div className="grid gap-4 border-t border-slate-100 p-5 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label="Traveler ID" value={mappedTraveler.travelerId} />
                  <Field label="Verification status" value={verificationLabel(selectedTraveler.verificationStatus)} />
                  <Field label="Travel status" value={tripStatusLabel(selectedTraveler.travelStatus)} />
                  <Field label="Trust score" value={Number.isFinite(selectedTraveler.trustScore) ? String(selectedTraveler.trustScore) : unavailable} />
                  <Field label="Email" value={valueOrUnavailable(mappedTraveler.email)} />
                  <Field label="Phone" value={valueOrUnavailable(mappedTraveler.phone)} />
                  <Field label="Total trips" value={numberOrUnavailable(selectedTraveler.totalTrips)} />
                  <Field label="Completed trips" value={numberOrUnavailable(selectedTraveler.completedTrips)} />
                  <Field label="Cancelled trips" value={numberOrUnavailable(selectedTraveler.cancelledTrips)} />
                </div>
              </details>
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function numberOrUnavailable(value: number): string {
  return Number.isFinite(value) ? String(value) : unavailable
}

function Field({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-medium text-slate-800">{value}</p></div>
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-3"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-bold text-slate-800">{value}</p></div>
}

function BookingGroup({ title, bookings }: { title: string; bookings: BookingApiRecord[] }) {
  return <div className="mt-5">
    <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">{title}</h3>
    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
      {bookings.map((booking) => <li key={booking.bookingId} className="p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0"><p className="break-all font-mono text-sm font-semibold text-brand-700">{booking.bookingId}</p><p className="mt-1 text-xs text-slate-500">PNR: {valueOrUnavailable(booking.pnr)} · {valueOrUnavailable(booking.status)}</p></div>
          <p className="shrink-0 text-sm font-semibold text-slate-800">{formatAmount(booking.amount, booking.currency)}</p>
        </div>
        <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Provider" value={valueOrUnavailable(booking.provider)} />
          <Field label="Origin" value={valueOrUnavailable(booking.origin)} />
          <Field label="Destination" value={valueOrUnavailable(booking.destination)} />
          <Field label="Travel date" value={formatDate(booking.travelDate)} />
          <Field label="Traveler" value={valueOrUnavailable(booking.traveler?.name)} />
          <Field label="Blockchain hash" value={valueOrUnavailable(booking.blockchainHash)} />
        </div>
      </li>)}
    </ul>
  </div>
}

function InlineWarning({ message }: { message: string }) {
  return <p role="status" className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"><AlertCircle size={15} className="mt-0.5 shrink-0" />{message}</p>
}

function EmptyCard({ title }: { title: string }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">{title}</section>
}
