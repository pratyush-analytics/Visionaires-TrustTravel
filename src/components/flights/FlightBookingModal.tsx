import { useState } from 'react'
import {
  X,
  Plane,
  Check,
  ChevronRight,
  ChevronLeft,
  Luggage,
  User,
  ShieldCheck,
  Clock,
} from 'lucide-react'
import type { Flight } from '@/lib/flight-data'
import type { Booking, FlightBookingDetails } from '@/lib/booking-data'
import { generateBookingId, generatePNR, formatINR } from '@/lib/booking-data'
import type { Traveler } from '@/lib/traveler-data'
import { useDatabaseTravelers } from '@/lib/use-database-travelers'
import StatusBadge from '@/components/ui/StatusBadge'

// ─── Baggage options ─────────────────────────────────────────────

interface BaggageOption {
  label: string
  price: number
  desc: string
}

const BAGGAGE_OPTIONS: BaggageOption[] = [
  { label: 'No Extra Baggage',  price:    0, desc: 'Included 15 kg check-in + 7 kg cabin' },
  { label: 'Add 20 kg',         price:  499, desc: 'Total 20 kg check-in + 7 kg cabin' },
  { label: 'Add 25 kg',         price:  799, desc: 'Total 25 kg check-in + 7 kg cabin' },
  { label: 'Add 32 kg',         price: 1199, desc: 'Total 32 kg check-in + 7 kg cabin' },
]

// ─── Step indicator ───────────────────────────────────────────────

const STEPS = ['Select Traveler', 'Baggage', 'Review', 'Confirmed']

function StepBar({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-0 px-6 pt-1 pb-3 border-b border-slate-200 overflow-x-auto">
      {STEPS.map((label, i) => {
        const done   = i < step - 1
        const active = i === step - 1
        return (
          <div key={label} className="flex items-center gap-0 flex-shrink-0">
            <div className="flex flex-col items-center">
              <div className={[
                'w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold',
                done   ? 'bg-emerald-500 text-white' : '',
                active ? 'bg-brand-600 text-white'   : '',
                !done && !active ? 'bg-slate-200 text-slate-500' : '',
              ].join(' ')}>
                {done ? <Check size={11} /> : i + 1}
              </div>
              <span className={`text-[9px] mt-0.5 font-medium ${active ? 'text-brand-600' : 'text-slate-400'}`}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`w-10 h-px mx-1 mb-4 ${i < step - 1 ? 'bg-emerald-400' : 'bg-slate-200'}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── Traveler selector ────────────────────────────────────────────

function TravelerSelector({
  selected,
  onSelect,
  travelers,
  loading,
  error,
}: {
  selected: Traveler | null
  onSelect: (t: Traveler) => void
  travelers: Traveler[]
  loading: boolean
  error: string
}) {
  return (
    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
      {loading && <p className="text-xs text-slate-500">Loading travelers from the database…</p>}
      {error && <p role="alert" className="text-xs text-rose-700">Could not load travelers: {error}</p>}
      {!loading && !error && travelers.length === 0 && <p className="text-xs text-slate-500">No database travelers are available. Add a traveler before booking.</p>}
      {travelers.map(t => {
        const isSelected = selected?.travelerId === t.travelerId
        const initials = t.name.split(' ').map(n => n[0] ?? '').join('').toUpperCase().slice(0, 2)
        return (
          <button
            key={t.travelerId}
            onClick={() => onSelect(t)}
            className={[
              'w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-colors',
              isSelected
                ? 'border-brand-400 bg-brand-50'
                : 'border-slate-200 bg-white hover:bg-slate-50',
            ].join(' ')}
          >
            <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-bold flex-shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-800">{t.name}</p>
              <p className="text-[11px] text-slate-400 font-mono">{t.travelerId}</p>
            </div>
            <StatusBadge
              variant={t.verificationStatus === 'Verified' ? 'verified' : 'pending'}
              label={t.verificationStatus}
            />
            {isSelected && <Check size={14} className="text-brand-600 flex-shrink-0" />}
          </button>
        )
      })}
    </div>
  )
}

// ─── Trust record preview (shown on confirmation) ─────────────────

function TrustRecordPreview() {
  const steps = [
    'Booking Created',
    'Traveler Linked',
    'Booking Confirmed',
    'Ready for Verification',
  ]
  return (
    <div className="border border-slate-200 rounded-xl p-4 bg-slate-50">
      <div className="flex items-center gap-2 mb-3">
        <ShieldCheck size={15} className="text-brand-600" />
        <p className="text-xs font-bold text-brand-700 uppercase tracking-wide">TrustTravel Booking Record</p>
        <span className="badge bg-amber-50 text-amber-700 border border-amber-200 text-[9px]">Prototype Trust Record</span>
      </div>
      <div className="flex items-center gap-0">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center gap-0 flex-1">
            <div className="flex flex-col items-center flex-1">
              <div className="w-2 h-2 rounded-full bg-emerald-400" />
              <p className="text-[9px] text-slate-500 text-center mt-1 leading-tight">{s}</p>
            </div>
            {i < steps.length - 1 && <div className="h-px w-full bg-emerald-300 mb-3 flex-shrink-0" />}
          </div>
        ))}
      </div>
      <p className="text-[10px] text-slate-400 text-center mt-3">
        Saving this booking creates a prototype TrustTravel ledger record.
      </p>
    </div>
  )
}

// ─── Main modal ───────────────────────────────────────────────────

interface FlightBookingModalProps {
  flight: Flight
  adults: number
  onClose: () => void
  onBookingConfirmed: (b: Booking) => Promise<Booking>
  onGoToBookings: () => void
}

export default function FlightBookingModal({
  flight,
  adults,
  onClose,
  onBookingConfirmed,
  onGoToBookings,
}: FlightBookingModalProps) {
  const [step, setStep]               = useState(1)
  const [traveler, setTraveler]       = useState<Traveler | null>(null)
  const [baggageIdx, setBaggageIdx]   = useState(0)
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const { travelers, loading: travelersLoading, error: travelersError } = useDatabaseTravelers()

  const baggage   = BAGGAGE_OPTIONS[baggageIdx] ?? BAGGAGE_OPTIONS[0]!
  const totalFare = flight.baseFare + flight.taxes + baggage.price

  async function handleConfirm() {
    if (!traveler) return
    setSaving(true)
    setSaveError('')
    const pnr = generatePNR()
    const id  = generateBookingId('Flight')
    const details: FlightBookingDetails = {
      flightId:        flight.id,
      airline:         flight.airline,
      flightNumber:    flight.flightNumber,
      originCode:      flight.originCode,
      originCity:      flight.originCity,
      destinationCode: flight.destinationCode,
      destinationCity: flight.destinationCity,
      departure:       flight.departure,
      arrival:         flight.arrival,
      duration:        flight.duration,
      stops:           flight.stops,
      cabinClass:      flight.cabinClass,
      checkedBaggage:  baggage.label === 'No Extra Baggage' ? flight.checkedBaggage : baggage.label.replace('Add ', ''),
      extraBaggage:    baggage.label,
      pnr,
    }
    const booking: Booking = {
      id,
      type:          'Flight',
      travelerName:  traveler.name,
      travelerId:    traveler.travelerId,
      displayRoute:  `${flight.originCode} → ${flight.destinationCode}`,
      baseFare:      flight.baseFare,
      taxes:         flight.taxes,
      extraCharges:  baggage.price,
      total:         totalFare,
      status:        'Confirmed',
      createdAt:     new Date().toISOString(),
      flightDetails: details,
    }
    try {
      const persistedBooking = await onBookingConfirmed(booking)
      setConfirmedBooking(persistedBooking)
      setStep(4)
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save this booking.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40" onClick={step < 4 ? onClose : undefined} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Flight Booking"
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col">

          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-2">
              <Plane size={16} className="text-brand-600" />
              <span className="text-sm font-bold text-slate-800">
                {flight.originCode} → {flight.destinationCode}
              </span>
              <span className="text-[11px] text-slate-400">
                {flight.airline} · {flight.flightNumber}
              </span>
            </div>
            {step < 4 && (
              <button onClick={onClose} aria-label="Close" className="p-1.5 text-slate-400 hover:text-slate-700">
                <X size={16} />
              </button>
            )}
          </div>

          <StepBar step={step} />

          {/* Scrollable body */}
          <div className="flex-1 overflow-y-auto px-6 py-5">

            {/* ── Step 1: Select Traveler ── */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <User size={15} className="text-slate-500" />
                  <p className="text-sm font-semibold text-slate-800">Select Traveler</p>
                </div>
                <TravelerSelector selected={traveler} onSelect={setTraveler} travelers={travelers} loading={travelersLoading} error={travelersError} />
                {!traveler && (
                  <p className="text-xs text-amber-600 text-center">Please select a traveler to continue.</p>
                )}
              </div>
            )}

            {/* ── Step 2: Baggage ── */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Luggage size={15} className="text-slate-500" />
                  <p className="text-sm font-semibold text-slate-800">Baggage Options</p>
                </div>
                <div className="space-y-2">
                  {BAGGAGE_OPTIONS.map((opt, i) => (
                    <button
                      key={opt.label}
                      onClick={() => setBaggageIdx(i)}
                      className={[
                        'w-full flex items-center justify-between p-3 rounded-xl border text-left transition-colors',
                        i === baggageIdx
                          ? 'border-brand-400 bg-brand-50'
                          : 'border-slate-200 hover:bg-slate-50',
                      ].join(' ')}
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{opt.label}</p>
                        <p className="text-[11px] text-slate-400">{opt.desc}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-800">
                          {opt.price === 0 ? 'Included' : `+ ${formatINR(opt.price)}`}
                        </span>
                        {i === baggageIdx && <Check size={14} className="text-brand-600" />}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ── Step 3: Review ── */}
            {step === 3 && traveler && (
              <div className="space-y-4">
                {saveError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{saveError}</p>}
                {/* Flight summary */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Flight</p>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-800">{flight.originCode} → {flight.destinationCode}</p>
                      <p className="text-xs text-slate-500">{flight.airline} · {flight.flightNumber} · {flight.stops}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">{flight.departure} – {flight.arrival}</p>
                      <div className="flex items-center gap-1 justify-end mt-0.5">
                        <Clock size={10} className="text-slate-400" />
                        <p className="text-[11px] text-slate-400">{flight.duration}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap pt-1">
                    <span className="badge bg-slate-100 text-slate-600 border border-slate-200">{flight.cabinClass}</span>
                    <span className="badge bg-slate-100 text-slate-600 border border-slate-200">{baggage.label === 'No Extra Baggage' ? flight.checkedBaggage : baggage.label.replace('Add ', '')} check-in</span>
                    {flight.refundable && <span className="badge bg-emerald-50 text-emerald-700 border border-emerald-200">Refundable</span>}
                  </div>
                </div>

                {/* Traveler summary */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Traveler</p>
                  <p className="text-sm font-semibold text-slate-800">{traveler.name}</p>
                  <p className="text-xs text-slate-500">{traveler.travelerId} · {traveler.email}</p>
                </div>

                {/* Fare breakdown */}
                <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1">Fare Breakdown</p>
                  <div className="flex justify-between text-sm"><span className="text-slate-600">Base Fare ({adults} traveler{adults > 1 ? 's' : ''})</span><span className="font-medium">{formatINR(flight.baseFare)}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-slate-600">Taxes &amp; Surcharges</span><span className="font-medium">{formatINR(flight.taxes)}</span></div>
                  {baggage.price > 0 && (
                    <div className="flex justify-between text-sm"><span className="text-slate-600">Extra Baggage</span><span className="font-medium">{formatINR(baggage.price)}</span></div>
                  )}
                  <div className="border-t border-slate-200 pt-2 flex justify-between text-base font-bold">
                    <span>Total</span><span className="text-brand-700">{formatINR(totalFare)}</span>
                  </div>
                </div>

                <div className="px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="text-xs text-amber-700 font-semibold text-center">DEMO BOOKING — NO REAL PAYMENT</p>
                </div>
              </div>
            )}

            {/* ── Step 4: Confirmation ── */}
            {step === 4 && confirmedBooking && (
              <div className="space-y-4 text-center">
                <div className="flex flex-col items-center gap-2 py-4">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
                    <Check size={28} className="text-emerald-600" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">Booking Confirmed!</h3>
                  <p className="text-sm text-slate-500">Your demo flight booking is confirmed.</p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left space-y-2">
                  <div className="flex justify-between">
                    <span className="text-xs text-slate-500">Booking ID</span>
                    <span className="text-xs font-mono font-bold text-brand-700">{confirmedBooking.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-slate-500">PNR</span>
                    <span className="text-xs font-mono font-bold text-slate-800">{confirmedBooking.flightDetails?.pnr}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-slate-500">Route</span>
                    <span className="text-xs font-semibold">{confirmedBooking.displayRoute}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-slate-500">Traveler</span>
                    <span className="text-xs font-semibold">{confirmedBooking.travelerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-slate-500">Total</span>
                    <span className="text-xs font-bold text-brand-700">{formatINR(confirmedBooking.total)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-slate-500">Status</span>
                    <StatusBadge variant="success" label="Confirmed" dot />
                  </div>
                </div>

                <div className="px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="text-[10px] text-amber-700 font-semibold">DEMO BOOKING — NO REAL PAYMENT OR TICKET</p>
                </div>

                <TrustRecordPreview />
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between gap-3">
            {step < 4 && (
              <button
                onClick={step > 1 ? () => setStep(s => s - 1) : onClose}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <ChevronLeft size={14} />
                {step === 1 ? 'Cancel' : 'Back'}
              </button>
            )}

            {step === 1 && (
              <button
                disabled={!traveler}
                onClick={() => setStep(2)}
                className="flex items-center gap-1.5 px-5 py-2 text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg disabled:opacity-40 disabled:pointer-events-none ml-auto"
              >
                Next <ChevronRight size={14} />
              </button>
            )}
            {step === 2 && (
              <button
                onClick={() => setStep(3)}
                className="flex items-center gap-1.5 px-5 py-2 text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg ml-auto"
              >
                Review <ChevronRight size={14} />
              </button>
            )}
            {step === 3 && (
              <button
                onClick={() => void handleConfirm()}
                disabled={saving}
                className="flex items-center gap-1.5 px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg ml-auto"
              >
                <Check size={14} /> {saving ? 'Saving booking…' : 'Confirm Demo Booking'}
              </button>
            )}
            {step === 4 && (
              <div className="flex gap-2 w-full">
                <button
                  onClick={onClose}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Close
                </button>
                <button
                  onClick={() => { onClose(); onGoToBookings() }}
                  className="flex-1 px-4 py-2 text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg"
                >
                  View All Bookings
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
