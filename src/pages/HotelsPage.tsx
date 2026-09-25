import { useState, useMemo } from 'react'
import {
  Hotel,
  Search,
  Star,
  MapPin,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  ArrowUpDown,
  RotateCcw,
  X,
  Check,
  Wifi,
  Users,
} from 'lucide-react'
import { HOTEL_CITIES, getHotelsByCity, calcHotelTotal } from '@/lib/hotel-data'
import type { Hotel as HotelType, PropertyType } from '@/lib/hotel-data'
import type { Booking } from '@/lib/booking-data'
import { formatINR, generatePNR } from '@/lib/booking-data'
import { api } from '@/lib/api'
import StatusBadge from '@/components/ui/StatusBadge'
import EmptyState from '@/components/ui/EmptyState'
import { ToastContainer } from '@/components/ui/Toast'
import type { ToastData } from '@/components/ui/Toast'
import HotelBookingModal from '@/components/hotels/HotelBookingModal'

// ─── Types ───────────────────────────────────────────────────────

type PriceFilter    = 'all' | 'under5k' | '5k-15k' | 'over15k'
type RatingFilter   = 'all' | '5' | '4+'
type SortBy         = 'price' | 'rating'

interface SearchParams {
  city:      string
  checkIn:   string
  checkOut:  string
  guests:    number
  rooms:     number
}

// ─── Helpers ─────────────────────────────────────────────────────

function todayStr(): string {
  return new Date().toISOString().split('T')[0] ?? ''
}

function tomorrowStr(): string {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().split('T')[0] ?? ''
}

function nightsBetween(a: string, b: string): number {
  const diff = new Date(b).getTime() - new Date(a).getTime()
  return Math.max(1, Math.round(diff / 86400000))
}

function toastId(): string {
  return `ht-${Date.now()}`
}

function matchesPrice(hotel: HotelType, filter: PriceFilter): boolean {
  const minPrice = Math.min(...hotel.rooms.map(r => r.pricePerNight))
  switch (filter) {
    case 'under5k':  return minPrice < 5000
    case '5k-15k':   return minPrice >= 5000 && minPrice <= 15000
    case 'over15k':  return minPrice > 15000
    default:         return true
  }
}

function matchesRating(hotel: HotelType, filter: RatingFilter): boolean {
  if (filter === '5')  return hotel.rating === 5
  if (filter === '4+') return hotel.rating >= 4
  return true
}

// ─── Star display ─────────────────────────────────────────────────

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={11}
          className={i < rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-200'}
        />
      ))}
    </div>
  )
}

// ─── Hotel Details Drawer ─────────────────────────────────────────

function HotelDetailsDrawer({
  hotel,
  nights,
  rooms,
  guests,
  onClose,
  onBook,
}: {
  hotel: HotelType
  nights: number
  rooms: number
  guests: number
  onClose: () => void
  onBook: () => void
}) {
  return (
    <>
      <div className="fixed inset-0 z-30 bg-black/30" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Hotel details"
        className="fixed top-0 right-0 z-40 h-full w-full max-w-sm bg-white shadow-xl flex flex-col"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Hotel size={16} className="text-brand-600" />
            <span className="text-sm font-bold text-slate-800 truncate max-w-[180px]">{hotel.name}</span>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1.5 text-slate-400 hover:text-slate-700">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Title block */}
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Stars rating={hotel.rating} />
              <span className="badge bg-slate-100 text-slate-600 border border-slate-200">{hotel.propertyType}</span>
            </div>
            <p className="text-lg font-bold text-slate-900">{hotel.name}</p>
            <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
              <MapPin size={11} />
              {hotel.location}, {hotel.city}
            </div>
            <p className="text-xs text-slate-500 mt-1 italic">"{hotel.highlight}"</p>
          </div>

          {/* Reviews */}
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-slate-900">{hotel.rating}.0</span>
            <Stars rating={hotel.rating} />
            <span className="text-xs text-slate-400">({hotel.reviewCount.toLocaleString()} reviews) · Demo Data</span>
          </div>

          {/* Amenities */}
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Amenities</p>
            <div className="flex flex-wrap gap-1.5">
              {hotel.amenities.map(a => (
                <div key={a} className="flex items-center gap-1 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600">
                  <Wifi size={9} className="text-slate-400" />
                  {a}
                </div>
              ))}
            </div>
          </div>

          {/* Rooms */}
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Room Options</p>
            <div className="space-y-2">
              {hotel.rooms.map(r => {
                const { total } = calcHotelTotal(r.pricePerNight, nights, rooms)
                return (
                  <div key={r.type} className="border border-slate-200 rounded-xl p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-800">{r.type} Room</p>
                      <p className="text-sm font-bold text-brand-700">{formatINR(r.pricePerNight)}<span className="text-[10px] font-normal text-slate-400">/night</span></p>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{r.description}</p>
                    <div className="flex items-center justify-between mt-1">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Users size={10} />
                        Up to {r.maxGuests} guests
                      </div>
                      {nights > 0 && (
                        <p className="text-[11px] text-slate-500 font-medium">
                          {formatINR(total)} for {nights}N · {rooms}R
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Stay summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 space-y-1">
            <p className="font-semibold text-slate-700">Your Stay</p>
            <div className="flex gap-3 flex-wrap">
              <span>{nights} night{nights > 1 ? 's' : ''}</span>
              <span>{guests} guest{guests > 1 ? 's' : ''}</span>
              <span>{rooms} room{rooms > 1 ? 's' : ''}</span>
            </div>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-slate-200">
          <button
            onClick={onBook}
            className="w-full py-2.5 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl transition-colors"
          >
            Select This Hotel
          </button>
        </div>
      </aside>
    </>
  )
}

// ─── Hotel card ───────────────────────────────────────────────────

function HotelCard({
  hotel,
  nights,
  rooms,
  onDetails,
  onBook,
}: {
  hotel: HotelType
  nights: number
  rooms: number
  onDetails: () => void
  onBook: () => void
}) {
  const lowestRoom = hotel.rooms.reduce((a, b) => a.pricePerNight < b.pricePerNight ? a : b)
  const { total } = calcHotelTotal(lowestRoom.pricePerNight, nights, rooms)

  return (
    <div className="card !p-0 overflow-hidden hover:shadow-md transition-shadow">
      <div className="p-4 space-y-3">
        {/* Top row: name + price */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <Stars rating={hotel.rating} />
              <span className="badge bg-slate-100 text-slate-600 border border-slate-200">{hotel.propertyType}</span>
              {hotel.available
                ? <span className="badge bg-emerald-50 text-emerald-700 border border-emerald-200"><Check size={9} />Available</span>
                : <StatusBadge variant="error" label="Full" />
              }
            </div>
            <p className="text-sm font-bold text-slate-900 leading-tight">{hotel.name}</p>
            <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
              <MapPin size={10} />
              {hotel.location}, {hotel.city}
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-xl font-bold text-brand-700">{formatINR(lowestRoom.pricePerNight)}</p>
            <p className="text-[10px] text-slate-400">per night</p>
            {nights > 0 && <p className="text-xs font-semibold text-slate-600">{formatINR(total)} total</p>}
          </div>
        </div>

        {/* Amenities */}
        <div className="flex gap-1.5 flex-wrap">
          {hotel.amenities.slice(0, 5).map(a => (
            <span key={a} className="badge bg-slate-50 text-slate-500 border border-slate-200">{a}</span>
          ))}
          {hotel.amenities.length > 5 && (
            <span className="badge bg-slate-50 text-slate-400 border border-slate-200">+{hotel.amenities.length - 5}</span>
          )}
        </div>

        {/* Tagline */}
        <p className="text-xs text-slate-500 italic">{hotel.highlight}</p>

        {/* Room summary */}
        <div className="flex gap-2 flex-wrap">
          {hotel.rooms.map(r => (
            <span key={r.type} className="badge bg-brand-50 text-brand-700 border border-brand-100">{r.type}</span>
          ))}
          <span className="text-[10px] text-slate-400 self-center">· {hotel.reviewCount.toLocaleString()} reviews</span>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-1">
          <button
            onClick={onDetails}
            className="flex-1 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            View Details
          </button>
          <button
            onClick={onBook}
            className="flex-1 py-2 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors"
          >
            Select Hotel
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Filters panel ────────────────────────────────────────────────

function FiltersPanel({
  priceFilter, ratingFilter, propFilter, sortBy, sortDir,
  onPrice, onRating, onProp, onSort, onSortDir, onReset,
  count, total,
}: {
  priceFilter:  PriceFilter
  ratingFilter: RatingFilter
  propFilter:   'all' | PropertyType
  sortBy:       SortBy
  sortDir:      'asc' | 'desc'
  onPrice:      (v: PriceFilter)              => void
  onRating:     (v: RatingFilter)             => void
  onProp:       (v: 'all' | PropertyType)     => void
  onSort:       (v: SortBy)                   => void
  onSortDir:    ()                             => void
  onReset:      ()                             => void
  count:        number
  total:        number
}) {
  const [open, setOpen] = useState(true)
  const sel = (active: boolean) =>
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
          <span className="badge bg-brand-50 text-brand-700 border border-brand-200">{count}/{total}</span>
        </div>
        {open ? <ChevronUp size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-400" />}
      </button>

      {open && (
        <div className="border-t border-slate-200 px-4 py-4 space-y-4">
          {/* Sort */}
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Sort By</p>
            <div className="flex flex-wrap gap-1.5">
              {(['price', 'rating'] as SortBy[]).map(s => (
                <button key={s} onClick={() => onSort(s)} className={sel(sortBy === s)}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
              <button
                onClick={onSortDir}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-600 hover:border-brand-300"
              >
                <ArrowUpDown size={11} />
                {sortDir === 'asc' ? '↑' : '↓'}
              </button>
            </div>
          </div>

          {/* Price */}
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Price / Night</p>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => onPrice('all')}      className={sel(priceFilter === 'all')}>All</button>
              <button onClick={() => onPrice('under5k')}  className={sel(priceFilter === 'under5k')}>Under ₹5k</button>
              <button onClick={() => onPrice('5k-15k')}   className={sel(priceFilter === '5k-15k')}>₹5k–₹15k</button>
              <button onClick={() => onPrice('over15k')}  className={sel(priceFilter === 'over15k')}>Above ₹15k</button>
            </div>
          </div>

          {/* Rating */}
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Rating</p>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => onRating('all')} className={sel(ratingFilter === 'all')}>All</button>
              <button onClick={() => onRating('5')}   className={sel(ratingFilter === '5')}>5★ Only</button>
              <button onClick={() => onRating('4+')}  className={sel(ratingFilter === '4+')}>4★ &amp; Above</button>
            </div>
          </div>

          {/* Property type */}
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Property Type</p>
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'Hotel', 'Resort', 'Boutique', 'Business'] as const).map(t => (
                <button key={t} onClick={() => onProp(t)} className={sel(propFilter === t)}>
                  {t === 'all' ? 'All' : t}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={onReset}
            className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-700"
          >
            <RotateCcw size={11} /> Reset filters
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Search form ──────────────────────────────────────────────────

function SearchForm({
  params, onChange, onSearch, error,
}: {
  params: SearchParams
  onChange: (p: SearchParams) => void
  onSearch: () => void
  error: string
}) {
  const set = <K extends keyof SearchParams>(k: K, v: SearchParams[K]) =>
    onChange({ ...params, [k]: v })
  const inputCls =
    'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-800 ' +
    'focus:outline-none focus:ring-2 focus:ring-brand-300 focus:border-brand-400'
  const labelCls = 'block text-xs font-semibold text-slate-600 mb-1'

  return (
    <div className="card space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* City */}
        <div>
          <label className={labelCls}>Destination</label>
          <select value={params.city} onChange={e => set('city', e.target.value)} className={inputCls}>
            <option value="">Select city</option>
            {HOTEL_CITIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Check-in */}
        <div>
          <label className={labelCls}>Check-in</label>
          <input
            type="date"
            value={params.checkIn}
            min={todayStr()}
            onChange={e => set('checkIn', e.target.value)}
            className={inputCls}
          />
        </div>

        {/* Check-out */}
        <div>
          <label className={labelCls}>Check-out</label>
          <input
            type="date"
            value={params.checkOut}
            min={params.checkIn || tomorrowStr()}
            onChange={e => set('checkOut', e.target.value)}
            className={inputCls}
          />
        </div>

        {/* Guests */}
        <div>
          <label className={labelCls}>Guests</label>
          <select value={params.guests} onChange={e => set('guests', Number(e.target.value))} className={inputCls}>
            {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n} Guest{n > 1 ? 's' : ''}</option>)}
          </select>
        </div>

        {/* Rooms */}
        <div>
          <label className={labelCls}>Rooms</label>
          <select value={params.rooms} onChange={e => set('rooms', Number(e.target.value))} className={inputCls}>
            {[1,2,3,4].map(n => <option key={n} value={n}>{n} Room{n > 1 ? 's' : ''}</option>)}
          </select>
        </div>
      </div>

      {error && <p className="text-sm text-rose-600 font-medium">{error}</p>}

      <div className="flex justify-end">
        <button
          onClick={onSearch}
          className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-sm transition-colors"
        >
          <Search size={15} /> Search Hotels
        </button>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────

interface HotelsPageProps {
  onBookingCreated: (b: Booking) => void
  onGoToBookings:   () => void
}

export default function HotelsPage({ onBookingCreated, onGoToBookings }: HotelsPageProps) {
  // Search
  const [params, setParams]   = useState<SearchParams>({ city: '', checkIn: '', checkOut: '', guests: 2, rooms: 1 })
  const [searchError, setSearchError] = useState('')
  const [searched, setSearched]       = useState(false)
  const [allHotels, setAllHotels]     = useState<HotelType[]>([])
  const [nights, setNights]           = useState(0)

  // Filters
  const [priceFilter,  setPriceFilter]  = useState<PriceFilter>('all')
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('all')
  const [propFilter,   setPropFilter]   = useState<'all' | PropertyType>('all')
  const [sortBy,       setSortBy]       = useState<SortBy>('rating')
  const [sortDir,      setSortDir]      = useState<'asc' | 'desc'>('desc')

  // Drawer / modal
  const [detailHotel,  setDetailHotel]  = useState<HotelType | null>(null)
  const [bookingHotel, setBookingHotel] = useState<HotelType | null>(null)

  // Toasts
  const [toasts, setToasts] = useState<ToastData[]>([])
  const pushToast = (msg: string, type: ToastData['type']) =>
    setToasts(prev => [...prev, { id: toastId(), message: msg, type }])
  const dismissToast = (id: string) =>
    setToasts(prev => prev.filter(t => t.id !== id))

  // Validate + search
  function handleSearch() {
    setSearchError('')
    if (!params.city)     return setSearchError('Please select a destination city.')
    if (!params.checkIn)  return setSearchError('Please select a check-in date.')
    if (!params.checkOut) return setSearchError('Please select a check-out date.')
    if (params.checkIn < todayStr())
      return setSearchError('Check-in date cannot be in the past.')
    if (params.checkOut <= params.checkIn)
      return setSearchError('Check-out date must be after check-in date.')

    const n = nightsBetween(params.checkIn, params.checkOut)
    setNights(n)
    setAllHotels(getHotelsByCity(params.city))
    setSearched(true)
    setPriceFilter('all'); setRatingFilter('all'); setPropFilter('all')
    setSortBy('rating'); setSortDir('desc')
  }

  // Filter + sort
  const displayHotels = useMemo(() => {
    let list = allHotels.filter(h => {
      if (!matchesPrice(h, priceFilter))   return false
      if (!matchesRating(h, ratingFilter)) return false
      if (propFilter !== 'all' && h.propertyType !== propFilter) return false
      return true
    })
    list = [...list].sort((a, b) => {
      let cmp = 0
      if (sortBy === 'rating') cmp = a.rating - b.rating
      if (sortBy === 'price') {
        const aMin = Math.min(...a.rooms.map(r => r.pricePerNight))
        const bMin = Math.min(...b.rooms.map(r => r.pricePerNight))
        cmp = aMin - bMin
      }
      return sortDir === 'asc' ? cmp : -cmp
    })
    return list
  }, [allHotels, priceFilter, ratingFilter, propFilter, sortBy, sortDir])

  function resetFilters() {
    setPriceFilter('all'); setRatingFilter('all'); setPropFilter('all')
    setSortBy('rating'); setSortDir('desc')
  }

  return (
    <div className="px-4 sm:px-5 lg:px-7 py-6 max-w-screen-2xl mx-auto space-y-5">

      {/* Page header */}
      <div className="flex items-start gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex-shrink-0">
          <Hotel size={20} className="text-brand-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 leading-tight">Hotels</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Search and book demo hotel stays. All hotels and prices are synthetic demo data.
          </p>
        </div>
      </div>

      {/* Search */}
      <SearchForm params={params} onChange={setParams} onSearch={handleSearch} error={searchError} />

      {/* Results */}
      {searched && (
        <div className="space-y-4">
          {/* Summary bar */}
          <div className="flex flex-wrap items-center gap-2 py-1">
            <span className="text-sm font-semibold text-slate-800">{params.city}</span>
            <span className="text-slate-400">·</span>
            <span className="text-sm text-slate-500">{params.checkIn} – {params.checkOut}</span>
            <span className="text-slate-400">·</span>
            <div className="flex items-center gap-1 text-sm text-slate-500">
              <Users size={13} />{params.guests} guest{params.guests > 1 ? 's' : ''}
            </div>
            <span className="text-slate-400">·</span>
            <span className="text-sm text-slate-500">{nights} night{nights > 1 ? 's' : ''}</span>
            <button
              onClick={() => setSearched(false)}
              className="ml-auto flex items-center gap-1 text-xs text-brand-600 hover:text-brand-700 font-medium"
            >
              <RotateCcw size={11} /> Modify search
            </button>
          </div>

          {allHotels.length === 0 ? (
            <div className="card">
              <EmptyState
                type="empty"
                title="No hotels in this city"
                description="This city has no hotels in the demo dataset. Please try another destination."
              />
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Filters sidebar */}
              <div className="lg:w-56 flex-shrink-0">
                <FiltersPanel
                  priceFilter={priceFilter}
                  ratingFilter={ratingFilter}
                  propFilter={propFilter}
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onPrice={setPriceFilter}
                  onRating={setRatingFilter}
                  onProp={setPropFilter}
                  onSort={v => { setSortBy(v); setSortDir(v === 'rating' ? 'desc' : 'asc') }}
                  onSortDir={() => setSortDir(d => d === 'asc' ? 'desc' : 'asc')}
                  onReset={resetFilters}
                  count={displayHotels.length}
                  total={allHotels.length}
                />
              </div>

              {/* Hotel cards */}
              <div className="flex-1 space-y-3">
                {displayHotels.length === 0 ? (
                  <div className="card">
                    <EmptyState
                      type="empty"
                      title="No hotels match your filters"
                      description="Try adjusting the price range, rating, or property type filter."
                    />
                  </div>
                ) : (
                  displayHotels.map(h => (
                    <HotelCard
                      key={h.id}
                      hotel={h}
                      nights={nights}
                      rooms={params.rooms}
                      onDetails={() => setDetailHotel(h)}
                      onBook={() => setBookingHotel(h)}
                    />
                  ))
                )}
              </div>
            </div>
          )}

          <p className="text-[11px] text-slate-400 border-t border-slate-200 pt-3">
            Hotel inventory and prices are local demo data; completed bookings are stored in TrustTravel.
          </p>
        </div>
      )}

      {/* Pre-search state */}
      {!searched && (
        <div className="card">
          <EmptyState
            type="empty"
            title="Search for hotels"
            description="Select your destination city, check-in, and check-out dates above to find available demo hotels."
          />
        </div>
      )}

      {/* Details drawer */}
      {detailHotel && (
        <HotelDetailsDrawer
          hotel={detailHotel}
          nights={nights}
          rooms={params.rooms}
          guests={params.guests}
          onClose={() => setDetailHotel(null)}
          onBook={() => { setBookingHotel(detailHotel); setDetailHotel(null) }}
        />
      )}

      {/* Booking modal */}
      {bookingHotel && (
        <HotelBookingModal
          hotel={bookingHotel}
          checkIn={params.checkIn}
          checkOut={params.checkOut}
          nights={nights}
          guests={params.guests}
          rooms={params.rooms}
          onClose={() => setBookingHotel(null)}
          onBookingConfirmed={async b => {
            try {
              const response = await api.bookings.create({
                bookingId: b.id,
                pnr: generatePNR(),
                travelerId: b.travelerId,
                type: 'HOTEL',
                provider: bookingHotel.name,
                destination: bookingHotel.city,
                travelDate: params.checkIn,
                amount: b.total,
                currency: 'INR',
                details: JSON.stringify(b.hotelDetails ?? {}),
              })
              if (!response.data) throw new Error('Booking was not returned by the API.')

              const persistedBooking: Booking = {
                ...b,
                id: response.data.bookingId,
                bookingId: response.data.bookingId,
                pnr: response.data.pnr,
                travelerId: response.data.travelerId,
                travelerName: response.data.traveler.name,
                blockchainHash: response.data.blockchainHash ?? response.blockchain?.transactionHash,
              }
              onBookingCreated(persistedBooking)
              pushToast(`Hotel booked and saved! ${persistedBooking.id} · ${bookingHotel.name}`, 'success')
              return persistedBooking
            } catch (error) {
              const message = error instanceof Error ? error.message : 'Failed to save hotel booking.'
              console.error('Hotel booking save failed:', error)
              pushToast(message, 'error')
              throw new Error(message)
            }
          }}
          onGoToBookings={onGoToBookings}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
