/**
 * TrustTravel — Booking module shared types
 * Phase 2: Core Travel Booking
 * All data is SYNTHETIC DEMO DATA only.
 */

export type BookingType = 'Flight' | 'Hotel'
export type BookingStatus = 'Confirmed' | 'Cancelled' | 'Pending' | 'Completed' | 'Refund Pending' | 'Refunded'

export interface FlightBookingDetails {
  flightId: string
  airline: string
  flightNumber: string
  originCode: string
  originCity: string
  destinationCode: string
  destinationCity: string
  departure: string
  arrival: string
  duration: string
  stops: string
  cabinClass: string
  checkedBaggage: string
  extraBaggage: string
  pnr: string
}

export interface HotelBookingDetails {
  hotelId: string
  hotelName: string
  city: string
  location: string
  roomType: string
  checkIn: string
  checkOut: string
  nights: number
  guests: number
  rooms: number
  pricePerNight: number
}

export interface Booking {
  bookingId?: string
  pnr?: string
  provider?: string
  origin?: string
  destination?: string
  travelDate?: string
  currency?: string
  blockchainHash?: string
  details?: string
  amount?: number
  id: string
  type: BookingType
  travelerName: string
  travelerId: string
  displayRoute: string   // "DEL → BOM" or "Taj Hotel, Delhi"
  baseFare: number
  taxes: number
  extraCharges: number   // baggage, etc.
  total: number
  status: BookingStatus
  createdAt: string      // ISO timestamp
  flightDetails?: FlightBookingDetails
  hotelDetails?: HotelBookingDetails
}

// ─── ID / PNR generators ─────────────────────────────────────────

export function generateBookingId(type: BookingType): string {
  const prefix = type === 'Flight' ? 'FL' : 'HT'
  const num = Math.floor(Math.random() * 90000) + 10000
  return `BK-${prefix}-${num}`
}

export function generatePNR(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)] ?? 'A').join('')
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}
