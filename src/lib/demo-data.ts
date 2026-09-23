/**
 * TrustTravel — Synthetic demo data
 * Phase 2: UI/UX
 *
 * All values are fictional and for demonstration purposes only.
 * No real traveler, booking, or personal data is used.
 */

import type {
  KpiMetric,
  TravelEvent,
  Booking,
  BaggageStatusEntry,
  BlockchainRecord,
  InsuranceSummary,
  JourneyStep,
} from '@/types'

// ─── KPI Metrics ────────────────────────────────────────────────

export const KPI_METRICS: KpiMetric[] = [
  {
    id: 'travelers',
    label: 'Total Travelers',
    value: '1,284',
    delta: '+12.4%',
    deltaPositive: true,
    icon: 'Users',
    description: 'Registered in the trust network',
  },
  {
    id: 'bookings',
    label: 'Active Bookings',
    value: '347',
    delta: '+8.2%',
    deltaPositive: true,
    icon: 'CalendarCheck',
    description: 'Across flights and hotels',
  },
  {
    id: 'events',
    label: 'Verified Events',
    value: '8,642',
    delta: '+18.7%',
    deltaPositive: true,
    icon: 'ShieldCheck',
    description: 'Blockchain-anchored records',
  },
  {
    id: 'baggage',
    label: 'Baggage Tracked',
    value: '1,926',
    delta: '+6.3%',
    deltaPositive: true,
    icon: 'BriefcaseMedical',
    description: 'Bags across transit checkpoints',
  },
  {
    id: 'insurance',
    label: 'Insurance Cases',
    value: '42',
    delta: '-4.1%',
    deltaPositive: false,
    icon: 'ShieldCheck',
    description: 'Active claims in processing',
  },
  {
    id: 'refunds',
    label: 'Automated Refunds',
    value: '128',
    delta: '+14.8%',
    deltaPositive: true,
    icon: 'Zap',
    description: 'Processed via smart contracts',
  },
]

// ─── Travel Events ───────────────────────────────────────────────

export const TRAVEL_EVENTS: TravelEvent[] = [
  {
    id: 'evt-001',
    event: 'Flight Booking',
    traveler: 'Rahul Sharma',
    service: 'IndiGo 6E-204',
    timestamp: '2 min ago',
    verification: 'Verified',
    status: 'Completed',
  },
  {
    id: 'evt-002',
    event: 'Hotel Check-in',
    traveler: 'Ananya Mehta',
    service: 'Grand Hyatt',
    timestamp: '8 min ago',
    verification: 'Verified',
    status: 'Completed',
  },
  {
    id: 'evt-003',
    event: 'Baggage Loaded',
    traveler: 'Arjun Kapoor',
    service: 'Air India AI-142',
    timestamp: '14 min ago',
    verification: 'Verified',
    status: 'Recorded',
  },
  {
    id: 'evt-004',
    event: 'Flight Delay',
    traveler: 'Priya Singh',
    service: 'Vistara UK-921',
    timestamp: '21 min ago',
    verification: 'Verified',
    status: 'Processed',
  },
  {
    id: 'evt-005',
    event: 'Identity Verification',
    traveler: 'Kavya Nair',
    service: 'Terminal 2, DEL',
    timestamp: '35 min ago',
    verification: 'Verified',
    status: 'Completed',
  },
  {
    id: 'evt-006',
    event: 'Insurance Claim',
    traveler: 'Vikram Rajan',
    service: 'Auto-trigger',
    timestamp: '52 min ago',
    verification: 'Verified',
    status: 'Processed',
  },
]

// ─── Active Bookings ─────────────────────────────────────────────

export const ACTIVE_BOOKINGS: Booking[] = [
  {
    id: 'TT-20481',
    traveler: 'Aarav Sharma',
    route: 'DEL → BOM',
    date: '22 Sep 2026',
    type: 'Flight',
    status: 'Confirmed',
  },
  {
    id: 'TT-20482',
    traveler: 'Meera Kapoor',
    route: 'DEL → DXB',
    date: '23 Sep 2026',
    type: 'Flight + Hotel',
    status: 'Confirmed',
  },
  {
    id: 'TT-20483',
    traveler: 'Rohan Verma',
    route: 'BLR → DEL',
    date: '24 Sep 2026',
    type: 'Flight',
    status: 'Processing',
  },
  {
    id: 'TT-20484',
    traveler: 'Divya Pillai',
    route: 'HYD → GOI',
    date: '25 Sep 2026',
    type: 'Flight + Hotel',
    status: 'Confirmed',
  },
  {
    id: 'TT-20485',
    traveler: 'Siddharth Rao',
    route: 'MUM → SIN',
    date: '26 Sep 2026',
    type: 'Flight',
    status: 'Processing',
  },
]

// ─── Baggage Status ──────────────────────────────────────────────

export const BAGGAGE_STATUSES: BaggageStatusEntry[] = [
  { phase: 'Checked In',  count: 412, color: 'bg-slate-400' },
  { phase: 'Loaded',      count: 387, color: 'bg-brand-400' },
  { phase: 'In Transit',  count: 524, color: 'bg-amber-400' },
  { phase: 'Arrived',     count: 481, color: 'bg-emerald-400' },
  { phase: 'Claimed',     count: 122, color: 'bg-emerald-600' },
]

// ─── Blockchain Records ──────────────────────────────────────────

export const BLOCKCHAIN_RECORDS: BlockchainRecord[] = [
  {
    block: '#102847',
    event: 'Booking Verified',
    hash: '0x7fa2...91c4',
    time: '2 sec ago',
    status: 'Confirmed',
  },
  {
    block: '#102846',
    event: 'Baggage Event Recorded',
    hash: '0x3e18...f72a',
    time: '14 sec ago',
    status: 'Confirmed',
  },
  {
    block: '#102845',
    event: 'Identity Verified',
    hash: '0xa4c9...2d81',
    time: '31 sec ago',
    status: 'Confirmed',
  },
  {
    block: '#102844',
    event: 'Insurance Event',
    hash: '0x91f3...7bc2',
    time: '48 sec ago',
    status: 'Confirmed',
  },
  {
    block: '#102843',
    event: 'Refund Automated',
    hash: '0xd2a7...4e59',
    time: '1 min ago',
    status: 'Confirmed',
  },
  {
    block: '#102842',
    event: 'Hotel Confirmed',
    hash: '0x58b1...c9a3',
    time: '2 min ago',
    status: 'Confirmed',
  },
]

// ─── Insurance Summary ───────────────────────────────────────────

export const INSURANCE_SUMMARY: InsuranceSummary = {
  activePolicies: 286,
  claimsProcessing: 12,
  automatedPayouts: 34,
  pendingVerification: 5,
  recentClaims: [
    { id: 'CLM-8841', traveler: 'Rahul Sharma',  type: 'Flight Delay',     amount: '₹4,500',  status: 'Approved' },
    { id: 'CLM-8840', traveler: 'Priya Singh',   type: 'Cancellation',     amount: '₹12,200', status: 'Processing' },
    { id: 'CLM-8839', traveler: 'Arjun Kapoor',  type: 'Baggage Loss',     amount: '₹8,000',  status: 'Processing' },
    { id: 'CLM-8838', traveler: 'Ananya Mehta',  type: 'Medical Emergency', amount: '₹25,000', status: 'Pending' },
  ],
}

// ─── Travel Journey Steps ────────────────────────────────────────

export const JOURNEY_STEPS: JourneyStep[] = [
  {
    id: 'step-1',
    title: 'Traveler',
    description: 'Digital identity registered in the trust network',
    status: 'Completed',
    icon: 'User',
  },
  {
    id: 'step-2',
    title: 'Booking',
    description: 'Flight or hotel booking initiated via platform',
    status: 'Completed',
    icon: 'CalendarCheck',
  },
  {
    id: 'step-3',
    title: 'Identity Verified',
    description: 'Credentials verified against trust registry',
    status: 'Verified',
    icon: 'Fingerprint',
  },
  {
    id: 'step-4',
    title: 'Travel Event',
    description: 'Check-in, boarding, or baggage checkpoint recorded',
    status: 'Recorded',
    icon: 'Plane',
  },
  {
    id: 'step-5',
    title: 'Blockchain Record',
    description: 'Event anchored to the permissioned ledger',
    status: 'Recorded',
    icon: 'Network',
  },
  {
    id: 'step-6',
    title: 'Smart Contract',
    description: 'Contract conditions evaluated automatically',
    status: 'Ready',
    icon: 'FileCode',
  },
  {
    id: 'step-7',
    title: 'Automated Action',
    description: 'Insurance payout, refund, or notification triggered',
    status: 'Ready',
    icon: 'Zap',
  },
]

// ─── Trust Network ───────────────────────────────────────────────

export const TRUST_NETWORK = {
  status: 'Operational' as const,
  participants: 24,
  verifiedNodes: 21,
  transactionsToday: 1284,
  verificationRate: '99.7%',
  stakeholders: [
    'Traveler',
    'Travel Platform',
    'Airline',
    'Hotel',
    'Insurance',
    'Tourism Authority',
  ],
}
