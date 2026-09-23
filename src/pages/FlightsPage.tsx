import { useState, useMemo } from 'react'
import {
  Plane,
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  X,
  Clock,
  Luggage,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Info,
  Users,
} from 'lucide-react'
import { AIRPORTS, generateFlights } from '@/lib/flight-data'
import type { Flight, CabinClass, TripType } from '@/lib/flight-data'
import type { Booking } from '@/lib/booking-data'
import { formatINR } from '@/lib/booking-data'
import { api } from '@/lib/api'
import StatusBadge from '@/components/ui/StatusBadge'
import EmptyState from '@/components/ui/EmptyState'
import { ToastContainer } from '@/components/ui/Toast'
import type { ToastData } from '@/components/ui/Toast'
import FlightBookingModal from '@/components/flights/FlightBookingModal'

// ─── Types ───────────────────────────────────────────────────────

type StopFilter = 'All' | 'Non-stop' | '1 Stop'
type SortBy = 'price' | 'duration' | 'departure'
type PriceRange = 'all' | 'under4k' | '4k-8k' | 'over8k'

interface SearchParams {
  tripType: TripType
  origin: string
  destination: string
  departDate: string
  returnDate: string
  adults: number
  children: number
  infants: number
  cabinClass: CabinClass
}

// ─── Helpers ─────────────────────────────────────────────────────

function todayStr(): string {
  return new Date().toISOString().split('T')[0] ?? ''
}

function toastId(): string {
  return `t-${Date.now()}`
}

function passengerLabel(p: SearchParams): string {
  const total = p.adults + p.children + p.infants
  return `${total} Passenger${total > 1 ? 's' : ''}`
}

function priceInRange(price: number, range: PriceRange): boolean {
  switch (range) {
    case 'under4k':
      return price < 4000
    case '4k-8k':
      return price >= 4000 && price <= 8000
    case 'over8k':
      return price > 8000
    default:
      return true
  }
}

// ─── Flight Details Drawer ────────────────────────────────────────

function FlightDetailsDrawer({
  flight,
  onClose,
  onBook,
}: {
  flight: Flight
  onClose: () => void
  onBook: () => void
}) {
  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-black/30"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Flight details"
        className="fixed top-0 right-0 z-40 h-full w-full max-w-sm bg-white shadow-xl flex flex-col"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Plane size={16} className="text-brand-600" />
            <span className="text-sm font-bold text-slate-800">
              Flight Details
            </span>
          </div>

          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-slate-400 hover:text-slate-700"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Route */}
          <div className="flex items-center justify-between">
            <div className="w-full">
              <div className="flex items-center gap-3">
                <div className="text-center">
                  <p className="text-xl font-bold text-slate-900">
                    {flight.originCode}
                  </p>
                  <p className="text-xs text-slate-400">
                    {flight.originCity}
                  </p>
                </div>

                <div className="flex flex-col items-center gap-1 flex-1 min-w-0 px-2">
                  <p className="text-[10px] text-slate-400">
                    {flight.duration}
                  </p>

                  <div className="flex items-center w-full gap-1">
                    <div className="h-px flex-1 bg-slate-300" />
                    <Plane
                      size={12}
                      className="text-slate-400 rotate-90 hidden"
                    />
                    <div className="h-px flex-1 bg-slate-300" />
                  </div>

                  <p className="text-[10px] text-slate-400">
                    {flight.stops}
                  </p>
                </div>

                <div className="text-center">
                  <p className="text-xl font-bold text-slate-900">
                    {flight.destinationCode}
                  </p>
                  <p className="text-xs text-slate-400">
                    {flight.destinationCity}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Schedule */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
              Schedule
            </p>

            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Departure</span>
              <span className="font-semibold">
                {flight.departure} · {flight.originCity}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Arrival</span>
              <span className="font-semibold">
                {flight.arrival} · {flight.destinationCity}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Duration</span>
              <span className="font-semibold">{flight.duration}</span>
            </div>

            {flight.stopInfo && (
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Via</span>
                <span className="font-semibold">{flight.stopInfo}</span>
              </div>
            )}
          </div>

          {/* Airline */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
              Airline
            </p>

            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Airline</span>
              <span className="font-semibold">{flight.airline}</span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Flight No.</span>
              <span className="font-mono font-semibold">
                {flight.flightNumber}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Cabin</span>
              <span className="font-semibold">{flight.cabinClass}</span>
            </div>
          </div>

          {/* Baggage */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
              Baggage
            </p>

            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Check-in Baggage</span>
              <span className="font-semibold">
                {flight.checkedBaggage}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Cabin Baggage</span>
              <span className="font-semibold">
                {flight.cabinBaggage}
              </span>
            </div>
          </div>

          {/* Fare */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
              Fare
            </p>

            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Base Fare</span>
              <span className="font-semibold">
                {formatINR(flight.baseFare)}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Taxes &amp; Fees</span>
              <span className="font-semibold">
                {formatINR(flight.taxes)}
              </span>
            </div>

            <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-bold">
              <span>Total</span>
              <span className="text-brand-700">
                {formatINR(flight.baseFare + flight.taxes)}
              </span>
            </div>
          </div>

          {/* Policies */}
          <div className="flex gap-2 flex-wrap">
            <StatusBadge
              variant={flight.refundable ? 'success' : 'neutral'}
              label={flight.refundable ? 'Refundable' : 'Non-refundable'}
            />

            <StatusBadge
              variant={flight.seatsAvailable <= 5 ? 'warning' : 'info'}
              label={`${flight.seatsAvailable} seats left`}
            />
          </div>
        </div>

        <div className="px-5 py-4 border-t border-slate-200">
          <button
            onClick={onBook}
            className="w-full py-2.5 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl transition-colors"
          >
            Select This Flight
          </button>
        </div>
      </aside>
    </>
  )
}

// ─── Flight Card ──────────────────────────────────────────────────

function FlightCard({
  flight,
  onDetails,
  onBook,
}: {
  flight: Flight
  onDetails: () => void
  onBook: () => void
}) {
  const total = flight.baseFare + flight.taxes

  return (
    <div className="card !p-0 overflow-hidden hover:shadow-md transition-shadow">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4">
        {/* Airline */}
        <div className="flex items-center gap-3 sm:w-44 flex-shrink-0">
          <div className="w-9 h-9 rounded-lg bg-brand-50 border border-brand-100 flex items-center justify-center flex-shrink-0">
            <Plane size={16} className="text-brand-600" />
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-800 leading-tight">
              {flight.airline}
            </p>
            <p className="text-xs font-mono text-slate-400">
              {flight.flightNumber}
            </p>
          </div>
        </div>

        {/* Route */}
        <div className="flex items-center gap-3 flex-1">
          <div className="text-center">
            <p className="text-lg font-bold text-slate-900">
              {flight.departure}
            </p>
            <p className="text-xs font-semibold text-slate-600">
              {flight.originCode}
            </p>
          </div>

          <div className="flex-1 flex flex-col items-center gap-0.5 min-w-0">
            <div className="flex items-center gap-1 text-[10px] text-slate-400">
              <Clock size={10} />
              {flight.duration}
            </div>

            <div className="relative w-full flex items-center">
              <div className="h-px flex-1 bg-slate-300" />
              <div className="w-1.5 h-1.5 rounded-full bg-slate-400 mx-1 flex-shrink-0" />
              <div className="h-px flex-1 bg-slate-300" />
            </div>

            <p className="text-[10px] text-slate-500">
              {flight.stops}
              {flight.stopInfo ? ` · ${flight.stopInfo}` : ''}
            </p>
          </div>

          <div className="text-center">
            <p className="text-lg font-bold text-slate-900">
              {flight.arrival}
            </p>
            <p className="text-xs font-semibold text-slate-600">
              {flight.destinationCode}
            </p>
          </div>
        </div>

        {/* Tags */}
        <div className="hidden xl:flex flex-col gap-1 w-28 flex-shrink-0">
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <Luggage size={11} />
            {flight.checkedBaggage}
          </div>

          {flight.refundable && (
            <span className="text-[10px] font-medium text-emerald-600">
              ✓ Refundable
            </span>
          )}

          <span className="text-[10px] text-slate-400">
            {flight.seatsAvailable} seats left
          </span>
        </div>

        {/* Price */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 sm:w-36 flex-shrink-0">
          <div className="text-right">
            <p className="text-xl font-bold text-brand-700">
              {formatINR(total)}
            </p>
            <p className="text-[10px] text-slate-400">
              per person incl. taxes
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={onDetails}
              className="p-2 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
              aria-label="View details"
            >
              <Info size={15} />
            </button>

            <button
              onClick={onBook}
              className="px-4 py-2 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors"
            >
              Select
            </button>
          </div>
        </div>
      </div>

      {/* Mobile tags */}
      <div className="xl:hidden flex gap-2 px-4 pb-3 flex-wrap">
        <span className="badge bg-slate-100 text-slate-600 border border-slate-200">
          <Luggage size={10} />
          {flight.checkedBaggage}
        </span>

        {flight.refundable ? (
          <span className="badge bg-emerald-50 text-emerald-700 border border-emerald-200">
            Refundable
          </span>
        ) : (
          <span className="badge bg-slate-100 text-slate-500 border border-slate-200">
            Non-refundable
          </span>
        )}

        <span className="badge bg-slate-100 text-slate-500 border border-slate-200">
          {flight.seatsAvailable} seats
        </span>
      </div>
    </div>
  )
}

// ─── Search Form ──────────────────────────────────────────────────

interface SearchFormProps {
  params: SearchParams
  onChange: (p: SearchParams) => void
  onSearch: () => void
  error: string
}

function SearchForm({
  params,
  onChange,
  onSearch,
  error,
}: SearchFormProps) {
  const set = <K extends keyof SearchParams>(
    k: K,
    v: SearchParams[K],
  ) => onChange({ ...params, [k]: v })

  const inputCls =
    'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-800 ' +
    'focus:outline-none focus:ring-2 focus:ring-brand-300 focus:border-brand-400'

  const labelCls =
    'block text-xs font-semibold text-slate-600 mb-1'

  return (
    <div className="card space-y-4">
      {/* Trip type */}
      <div className="flex gap-2">
        {(['One Way', 'Round Trip'] as TripType[]).map(t => (
          <button
            key={t}
            onClick={() => set('tripType', t)}
            className={[
              'px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors',
              params.tripType === t
                ? 'bg-brand-600 text-white border-brand-600'
                : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300',
            ].join(' ')}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Origin */}
        <div>
          <label className={labelCls}>From</label>

          <select
            value={params.origin}
            onChange={e => set('origin', e.target.value)}
            className={inputCls}
          >
            <option value="">Select origin</option>

            {AIRPORTS.map(a => (
              <option key={a.code} value={a.code}>
                {a.code} — {a.city}
              </option>
            ))}
          </select>
        </div>

        {/* Destination */}
        <div>
          <label className={labelCls}>To</label>

          <select
            value={params.destination}
            onChange={e => set('destination', e.target.value)}
            className={inputCls}
          >
            <option value="">Select destination</option>

            {AIRPORTS
              .filter(a => a.code !== params.origin)
              .map(a => (
                <option key={a.code} value={a.code}>
                  {a.code} — {a.city}
                </option>
              ))}
          </select>
        </div>

        {/* Departure */}
        <div>
          <label className={labelCls}>Departure</label>

          <input
            type="date"
            value={params.departDate}
            min={todayStr()}
            onChange={e => set('departDate', e.target.value)}
            className={inputCls}
          />
        </div>

        {/* Return */}
        <div>
          <label className={labelCls}>
            Return{' '}
            {params.tripType === 'One Way' && (
              <span className="text-slate-400 font-normal">
                (optional)
              </span>
            )}
          </label>

          <input
            type="date"
            value={params.returnDate}
            min={params.departDate || todayStr()}
            disabled={params.tripType === 'One Way'}
            onChange={e => set('returnDate', e.target.value)}
            className={`${inputCls} disabled:bg-slate-50 disabled:text-slate-300`}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Adults */}
        <div>
          <label className={labelCls}>Adults</label>

          <select
            value={params.adults}
            onChange={e => set('adults', Number(e.target.value))}
            className={inputCls}
          >
            {[1, 2, 3, 4, 5, 6].map(n => (
              <option key={n} value={n}>
                {n} Adult{n > 1 ? 's' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Children */}
        <div>
          <label className={labelCls}>Children (2–11)</label>

          <select
            value={params.children}
            onChange={e => set('children', Number(e.target.value))}
            className={inputCls}
          >
            {[0, 1, 2, 3, 4].map(n => (
              <option key={n} value={n}>
                {n} Child{n !== 1 ? 'ren' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Infants */}
        <div>
          <label className={labelCls}>Infants (&lt;2)</label>

          <select
            value={params.infants}
            onChange={e => set('infants', Number(e.target.value))}
            className={inputCls}
          >
            {[0, 1, 2].map(n => (
              <option key={n} value={n}>
                {n} Infant{n !== 1 ? 's' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Cabin */}
        <div>
          <label className={labelCls}>Cabin Class</label>

          <select
            value={params.cabinClass}
            onChange={e =>
              set('cabinClass', e.target.value as CabinClass)
            }
            className={inputCls}
          >
            {(['Economy', 'Business', 'First'] as CabinClass[]).map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <p className="text-sm text-rose-600 font-medium">
          {error}
        </p>
      )}

      <div className="flex justify-end">
        <button
          onClick={onSearch}
          className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl transition-colors shadow-sm"
        >
          <Search size={15} />
          Search Flights
        </button>
      </div>
    </div>
  )
}

// ─── Filters ──────────────────────────────────────────────────────

interface FiltersProps {
  stopFilter: StopFilter
  priceRange: PriceRange
  onlyRefund: boolean
  sortBy: SortBy
  sortDir: 'asc' | 'desc'
  onStop: (v: StopFilter) => void
  onPrice: (v: PriceRange) => void
  onRefund: (v: boolean) => void
  onSort: (v: SortBy) => void
  onSortDir: () => void
  onReset: () => void
  count: number
  total: number
}

function FiltersPanel(p: FiltersProps) {
  const [open, setOpen] = useState(true)

  const selectCls = (active: boolean) =>
    `px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
      active
        ? 'bg-brand-600 text-white border-brand-600'
        : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300'
    }`

  return (
    <div className="card !p-0 overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center justify-between w-full px-4 py-3 text-sm font-semibold text-slate-800"
      >
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={14} className="text-slate-500" />

          Filters &amp; Sort

          <span className="badge bg-brand-50 text-brand-700 border border-brand-200">
            {p.count}/{p.total}
          </span>
        </div>

        {open ? (
          <ChevronUp size={14} className="text-slate-400" />
        ) : (
          <ChevronDown size={14} className="text-slate-400" />
        )}
      </button>

      {open && (
        <div className="border-t border-slate-200 px-4 py-4 space-y-4">
          {/* Sort */}
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">
              Sort By
            </p>

            <div className="flex flex-wrap gap-1.5">
              {(['price', 'duration', 'departure'] as SortBy[]).map(s => (
                <button
                  key={s}
                  onClick={() => p.onSort(s)}
                  className={selectCls(p.sortBy === s)}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}

              <button
                onClick={p.onSortDir}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-600 hover:border-brand-300 transition-colors"
                title={`Currently: ${
                  p.sortDir === 'asc'
                    ? 'Low → High'
                    : 'High → Low'
                }`}
              >
                <ArrowUpDown size={11} />
                {p.sortDir === 'asc' ? '↑' : '↓'}
              </button>
            </div>
          </div>

          {/* Stops */}
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">
              Stops
            </p>

            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Non-stop', '1 Stop'] as StopFilter[]).map(s => (
                <button
                  key={s}
                  onClick={() => p.onStop(s)}
                  className={selectCls(p.stopFilter === s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Price */}
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">
              Price Range
            </p>

            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => p.onPrice('all')}
                className={selectCls(p.priceRange === 'all')}
              >
                All
              </button>

              <button
                onClick={() => p.onPrice('under4k')}
                className={selectCls(p.priceRange === 'under4k')}
              >
                Under ₹4k
              </button>

              <button
                onClick={() => p.onPrice('4k-8k')}
                className={selectCls(p.priceRange === '4k-8k')}
              >
                ₹4k–₹8k
              </button>

              <button
                onClick={() => p.onPrice('over8k')}
                className={selectCls(p.priceRange === 'over8k')}
              >
                Above ₹8k
              </button>
            </div>
          </div>

          {/* Refundable */}
          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={p.onlyRefund}
                onChange={e => p.onRefund(e.target.checked)}
                className="w-3.5 h-3.5 accent-brand-600"
              />

              <span className="text-xs font-medium text-slate-700">
                Refundable only
              </span>
            </label>
          </div>

          <button
            onClick={p.onReset}
            className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 transition-colors"
          >
            <RotateCcw size={11} />
            Reset filters
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────

interface FlightsPageProps {
  onBookingCreated: (b: Booking) => void
  onGoToBookings: () => void
}

export default function FlightsPage({
  onBookingCreated,
  onGoToBookings,
}: FlightsPageProps) {
  const [params, setParams] = useState<SearchParams>({
    tripType: 'One Way',
    origin: '',
    destination: '',
    departDate: '',
    returnDate: '',
    adults: 1,
    children: 0,
    infants: 0,
    cabinClass: 'Economy',
  })

  const [searchError, setSearchError] = useState('')
  const [searched, setSearched] = useState(false)
  const [allFlights, setAllFlights] = useState<Flight[]>([])

  const [stopFilter, setStopFilter] = useState<StopFilter>('All')
  const [priceRange, setPriceRange] = useState<PriceRange>('all')
  const [onlyRefund, setOnlyRefund] = useState(false)
  const [sortBy, setSortBy] = useState<SortBy>('price')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const [detailFlight, setDetailFlight] =
    useState<Flight | null>(null)

  const [bookingFlight, setBookingFlight] =
    useState<Flight | null>(null)

  const [toasts, setToasts] = useState<ToastData[]>([])

  const pushToast = (
    msg: string,
    type: ToastData['type'],
  ) =>
    setToasts(prev => [
      ...prev,
      {
        id: toastId(),
        message: msg,
        type,
      },
    ])

  const dismissToast = (id: string) =>
    setToasts(prev => prev.filter(t => t.id !== id))

  // ─── Search ─────────────────────────────────────────────────────

  function handleSearch() {
    setSearchError('')

    if (!params.origin) {
      return setSearchError(
        'Please select an origin airport.',
      )
    }

    if (!params.destination) {
      return setSearchError(
        'Please select a destination airport.',
      )
    }

    if (params.origin === params.destination) {
      return setSearchError(
        'Origin and destination must be different.',
      )
    }

    if (!params.departDate) {
      return setSearchError(
        'Please select a departure date.',
      )
    }

    if (params.departDate < todayStr()) {
      return setSearchError(
        'Departure date cannot be in the past.',
      )
    }

    if (params.tripType === 'Round Trip') {
      if (!params.returnDate) {
        return setSearchError(
          'Please select a return date for Round Trip.',
        )
      }

      if (params.returnDate <= params.departDate) {
        return setSearchError(
          'Return date must be after departure date.',
        )
      }
    }

    const results = generateFlights(
      params.origin,
      params.destination,
      params.adults,
      params.cabinClass,
    )

    setAllFlights(results)
    setSearched(true)

    setStopFilter('All')
    setPriceRange('all')
    setOnlyRefund(false)
    setSortBy('price')
    setSortDir('asc')
  }

  // ─── Filtered flights ───────────────────────────────────────────

  const displayFlights = useMemo(() => {
    let list = allFlights.filter(f => {
      if (
        stopFilter !== 'All' &&
        f.stops !== stopFilter
      ) {
        return false
      }

      if (
        !priceInRange(
          f.baseFare + f.taxes,
          priceRange,
        )
      ) {
        return false
      }

      if (onlyRefund && !f.refundable) {
        return false
      }

      return true
    })

    list = [...list].sort((a, b) => {
      let cmp = 0

      if (sortBy === 'price') {
        cmp =
          a.baseFare +
          a.taxes -
          (b.baseFare + b.taxes)
      }

      if (sortBy === 'duration') {
        cmp = a.durationMins - b.durationMins
      }

      if (sortBy === 'departure') {
        cmp = a.departure.localeCompare(
          b.departure,
        )
      }

      return sortDir === 'asc' ? cmp : -cmp
    })

    return list
  }, [
    allFlights,
    stopFilter,
    priceRange,
    onlyRefund,
    sortBy,
    sortDir,
  ])

  function resetFilters() {
    setStopFilter('All')
    setPriceRange('all')
    setOnlyRefund(false)
    setSortBy('price')
    setSortDir('asc')
  }

  // ─── Render ─────────────────────────────────────────────────────

  return (
    <div className="px-4 sm:px-5 lg:px-7 py-6 max-w-screen-2xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex-shrink-0">
          <Plane
            size={20}
            className="text-brand-600"
          />
        </div>

        <div>
          <h1 className="text-xl font-bold text-slate-900 leading-tight">
            Flights
          </h1>

          <p className="text-sm text-slate-500 mt-0.5">
            Search and book demo flights across India.
            All prices and flights are synthetic demo
            data.
          </p>
        </div>
      </div>

      {/* Search */}
      <SearchForm
        params={params}
        onChange={setParams}
        onSearch={handleSearch}
        error={searchError}
      />

      {/* Results */}
      {searched && (
        <div className="space-y-4">

          {/* Summary */}
          <div className="flex flex-wrap items-center gap-2 py-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <span>{params.origin}</span>
              <span className="text-slate-400">→</span>
              <span>{params.destination}</span>
            </div>

            <span className="text-slate-400">·</span>

            <span className="text-sm text-slate-500">
              {params.departDate}
            </span>

            <span className="text-slate-400">·</span>

            <div className="flex items-center gap-1 text-sm text-slate-500">
              <Users size={13} />
              {passengerLabel(params)}
            </div>

            <span className="text-slate-400">·</span>

            <span className="text-sm text-slate-500">
              {params.cabinClass}
            </span>

            <button
              onClick={() => setSearched(false)}
              className="ml-auto flex items-center gap-1 text-xs text-brand-600 hover:text-brand-700 font-medium"
            >
              <RotateCcw size={11} />
              Modify search
            </button>
          </div>

          {/* Filters + results */}
          <div className="flex flex-col lg:flex-row gap-4">

            <div className="lg:w-56 flex-shrink-0">
              <FiltersPanel
                stopFilter={stopFilter}
                priceRange={priceRange}
                onlyRefund={onlyRefund}
                sortBy={sortBy}
                sortDir={sortDir}
                onStop={setStopFilter}
                onPrice={setPriceRange}
                onRefund={setOnlyRefund}
                onSort={v => {
                  setSortBy(v)
                  setSortDir('asc')
                }}
                onSortDir={() =>
                  setSortDir(d =>
                    d === 'asc' ? 'desc' : 'asc',
                  )
                }
                onReset={resetFilters}
                count={displayFlights.length}
                total={allFlights.length}
              />
            </div>

            <div className="flex-1 space-y-3">
              {displayFlights.length === 0 ? (
                <div className="card">
                  <EmptyState
                    type="empty"
                    title="No flights match your filters"
                    description="Try adjusting the stops, price range, or refundability filter."
                  />
                </div>
              ) : (
                displayFlights.map(f => (
                  <FlightCard
                    key={f.id}
                    flight={f}
                    onDetails={() =>
                      setDetailFlight(f)
                    }
                    onBook={() =>
                      setBookingFlight(f)
                    }
                  />
                ))
              )}
            </div>
          </div>

          <p className="text-[11px] text-slate-400 border-t border-slate-200 pt-3">
            TrustTravel · Phase 2 Demo · All flights,
            prices and availability are synthetic data
            only.
          </p>
        </div>
      )}

      {/* Initial state */}
      {!searched && (
        <div className="card">
          <EmptyState
            type="empty"
            title="Search for flights"
            description="Select your origin, destination, and travel dates above to find available demo flights."
          />
        </div>
      )}

      {/* Details drawer */}
      {detailFlight && (
        <FlightDetailsDrawer
          flight={detailFlight}
          onClose={() =>
            setDetailFlight(null)
          }
          onBook={() => {
            setBookingFlight(detailFlight)
            setDetailFlight(null)
          }}
        />
      )}

      {/* Booking modal */}
      {bookingFlight && (
        <FlightBookingModal
          flight={bookingFlight}
          adults={params.adults}
          onClose={() =>
            setBookingFlight(null)
          }

          /*
           * IMPORTANT:
           * The booking modal may contain an old synthetic
           * traveler ID. Before sending the booking to Prisma,
           * fetch a real traveler from the database.
           */
          onBookingConfirmed={async b => {
            try {
              const travelersResponse =
                await api.travelers.getAll()

              const travelers =
                (travelersResponse.data ??
                  []) as Array<{
                    travelerId: string
                    name: string
                    email?: string
                  }>

              if (travelers.length === 0) {
                throw new Error(
                  'No travelers found in the database. Please create a traveler first.',
                )
              }

              /*
               * Prefer the traveler ID coming from the
               * booking if it exists in the database.
               * Otherwise use the first database traveler.
               */
              const dbTraveler =
                travelers.find(
                  traveler =>
                    traveler.travelerId ===
                    b.travelerId,
                ) ?? travelers[0]

              const response =
                await api.bookings.create({
                  bookingId: b.id,
                  pnr:
                    b.flightDetails?.pnr ?? '',
                  travelerId:
                    dbTraveler.travelerId,
                  type: 'FLIGHT',
                  status: 'CONFIRMED',
                  provider:
                    b.flightDetails?.airline ?? '',
                  origin:
                    b.flightDetails?.originCode ?? '',
                  destination:
                    b.flightDetails
                      ?.destinationCode ?? '',
                  travelDate:
                    b.travelDate ?? '',
                  amount: b.total,
                  currency: 'INR',
                  details: JSON.stringify({
                    ...(b.flightDetails ?? {}),
                    travelerId:
                      dbTraveler.travelerId,
                    travelerName:
                      dbTraveler.name,
                    travelerEmail:
                      dbTraveler.email ?? '',
                  }),
                  blockchainHash:
                    b.blockchainHash ?? '',
                })

              if (!response.data) {
                throw new Error(
                  'Booking was not returned by the API.',
                )
              }

              /*
               * Update the local/session booking with
               * the real database traveler.
               */
              onBookingCreated({
                ...b,
                travelerId:
                  dbTraveler.travelerId,
                travelerName:
                  dbTraveler.name,
              })

              pushToast(
                `Flight booked and saved! ${b.id} · PNR: ${
                  b.flightDetails?.pnr ??
                  b.pnr ??
                  ''
                }`,
                'success',
              )
            } catch (error) {
              console.error(
                'Flight booking save failed:',
                error,
              )

              pushToast(
                error instanceof Error
                  ? error.message
                  : 'Failed to save flight booking.',
                'error',
              )
            }
          }}

          onGoToBookings={
            onGoToBookings
          }
        />
      )}

      <ToastContainer
        toasts={toasts}
        onDismiss={dismissToast}
      />
    </div>
  )
}