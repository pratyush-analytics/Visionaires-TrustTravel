/**
 * TrustTravel — Shared type definitions
 * Phase 2: UI/UX
 */

// ─── Navigation ────────────────────────────────────────────────

export type NavItemId =
  | 'dashboard'
  | 'travelers'
  | 'flights'
  | 'hotels'
  | 'bookings'
  | 'baggage'
  | 'identity'
  | 'insurance'
  | 'blockchain'
  | 'notifications'
  | 'settings'

export interface NavItem {
  id: NavItemId
  label: string
  icon: string
  badge?: string
}

export interface PageMeta {
  title: string
  description: string
}

// ─── Project ────────────────────────────────────────────────────

export interface ProjectMeta {
  name: string
  subtitle: string
  team: string
  year: string
  problemStatement: string
  theme: string
}

// ─── Dashboard Demo Data ────────────────────────────────────────

export interface KpiMetric {
  id: string
  label: string
  value: string
  delta: string
  deltaPositive: boolean
  icon: string
  description: string
}

export type EventStatus = 'Completed' | 'Processed' | 'Recorded' | 'Pending' | 'Verified'
export type BookingStatus = 'Confirmed' | 'Processing' | 'Cancelled' | 'Completed'
export type BookingType = 'Flight' | 'Hotel' | 'Flight + Hotel'
export type BaggagePhase = 'Checked In' | 'Loaded' | 'In Transit' | 'Arrived' | 'Claimed'

export interface TravelEvent {
  id: string
  event: string
  traveler: string
  service: string
  timestamp: string
  verification: 'Verified' | 'Pending'
  status: EventStatus
}

export interface Booking {
  id: string
  traveler: string
  route: string
  date: string
  type: BookingType
  status: BookingStatus
}

export interface BaggageStatusEntry {
  phase: BaggagePhase
  count: number
  color: string
}

export interface BlockchainRecord {
  block: string
  event: string
  hash: string
  time: string
  status: 'Confirmed' | 'Pending'
}

export interface InsuranceSummary {
  activePolicies: number
  claimsProcessing: number
  automatedPayouts: number
  pendingVerification: number
  recentClaims: RecentClaim[]
}

export interface RecentClaim {
  id: string
  traveler: string
  type: string
  amount: string
  status: 'Processing' | 'Approved' | 'Pending'
}

export type JourneyStepStatus = 'Completed' | 'Verified' | 'Recorded' | 'Ready' | 'Pending'

export interface JourneyStep {
  id: string
  title: string
  description: string
  status: JourneyStepStatus
  icon: string
}
