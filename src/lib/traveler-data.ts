import type { TravelerApiRecord } from '@/lib/api'

/**
 * TrustTravel — Traveler module data
 * Phase 3: Traveler Management
 *
 * All traveler records are SYNTHETIC DEMO DATA.
 * No real personal information is used.
 */

// ─── Types ──────────────────────────────────────────────────────

export type VerificationStatus = 'Verified' | 'Pending' | 'Unverified'
export type TravelStatus = 'Active' | 'Upcoming' | 'No Active Trip'
export type TravelerBookingType = 'Flight' | 'Hotel' | 'Flight + Hotel'
export type TravelerBookingStatus = 'Confirmed' | 'Processing' | 'Completed' | 'Cancelled'
export type HistoryEventType = 'Flight' | 'Hotel'
export type HistoryEventStatus = 'Completed' | 'Cancelled'

export interface TravelerBooking {
  id: string
  type: TravelerBookingType
  routeOrProperty: string
  date: string
  status: TravelerBookingStatus
}

export interface TravelHistoryEvent {
  id: string
  date: string
  sortDate: string   // YYYY-MM-DD for ordering
  type: HistoryEventType
  description: string
  status: HistoryEventStatus
}

export interface Traveler {
  /** Stable public/business identifier. Never the Prisma primary key. */
  travelerId: string
  name: string
  email: string
  phone: string
  dob: string
  nationality: string
  preferredLanguage: string
  verificationStatus: VerificationStatus
  travelStatus: TravelStatus
  activeBooking: string | null
  lastTravel: string        // display format e.g. "18 Sep 2026"
  lastTravelSort: string    // YYYY-MM-DD for sorting
  // Profile stats
  totalTrips: number
  completedTrips: number
  upcomingTrips: number
  preferredMode: string
  frequentRoute: string
  // Trust
  verificationLevel: string
  verificationDate: string
  trustStatus: string
  // Optional
  docRef?: string
  // Nested data
  bookings: TravelerBooking[]
  history: TravelHistoryEvent[]
}

export function mapTravelerApiRecord(record: TravelerApiRecord): Traveler {
  const verificationStatus: VerificationStatus = record.verificationStatus === 'VERIFIED'
    ? 'Verified'
    : record.verificationStatus === 'REJECTED'
      ? 'Unverified'
      : 'Pending'
  const travelStatus: TravelStatus = record.travelStatus === 'IN_TRANSIT'
    ? 'Active'
    : record.travelStatus === 'UPCOMING'
      ? 'Upcoming'
      : 'No Active Trip'
  const createdDate = new Date(record.createdAt)
  const lastTravelSort = Number.isNaN(createdDate.getTime())
    ? ''
    : createdDate.toISOString().slice(0, 10)

  return {
    travelerId: record.travelerId,
    name: record.name,
    email: record.email,
    phone: record.phone,
    dob: record.dateOfBirth ?? '',
    nationality: record.nationality ?? '',
    preferredLanguage: '',
    verificationStatus,
    travelStatus,
    activeBooking: null,
    lastTravel: lastTravelSort || '—',
    lastTravelSort,
    totalTrips: record.totalTrips,
    completedTrips: record.completedTrips,
    upcomingTrips: 0,
    preferredMode: '—',
    frequentRoute: '—',
    verificationLevel: verificationStatus,
    verificationDate: '—',
    trustStatus: verificationStatus,
    bookings: [],
    history: [],
  }
}

// ─── Synthetic dataset — 22 fictional traveler records ──────────

export const INITIAL_TRAVELERS: Traveler[] = [
  {
    travelerId: 'TRV-10001',
    name: 'Aarav Mehta',
    email: 'aarav.mehta@demo.trusttravel',
    phone: '+91 98100 11001',
    dob: '12 Mar 1990',
    nationality: 'Indian',
    preferredLanguage: 'English',
    verificationStatus: 'Verified',
    travelStatus: 'Active',
    activeBooking: 'FL-4821',
    lastTravel: '18 Sep 2026',
    lastTravelSort: '2026-09-18',
    totalTrips: 14,
    completedTrips: 12,
    upcomingTrips: 1,
    preferredMode: 'Air',
    frequentRoute: 'DEL → BOM',
    verificationLevel: 'Demo Level 2',
    verificationDate: '12 Sep 2026',
    trustStatus: 'Active',
    docRef: 'DOC-DEMO-4821',
    bookings: [
      { id: 'BK-28491', type: 'Flight',        routeOrProperty: 'DEL → BOM', date: '22 Sep 2026', status: 'Confirmed' },
      { id: 'BK-28492', type: 'Hotel',         routeOrProperty: 'Mumbai',     date: '22–25 Sep 2026', status: 'Confirmed' },
      { id: 'BK-28301', type: 'Flight',        routeOrProperty: 'BOM → DEL', date: '25 Sep 2026', status: 'Confirmed' },
    ],
    history: [
      { id: 'HE-001', date: '18 Sep 2026', sortDate: '2026-09-18', type: 'Flight', description: 'DEL → BOM', status: 'Completed' },
      { id: 'HE-002', date: '05 Aug 2026', sortDate: '2026-08-05', type: 'Hotel',  description: 'Mumbai — Taj Lands End', status: 'Completed' },
      { id: 'HE-003', date: '12 Jun 2026', sortDate: '2026-06-12', type: 'Flight', description: 'BOM → DEL', status: 'Completed' },
      { id: 'HE-004', date: '20 Apr 2026', sortDate: '2026-04-20', type: 'Flight', description: 'DEL → BLR', status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10002',
    name: 'Ananya Sharma',
    email: 'ananya.sharma@demo.trusttravel',
    phone: '+91 98200 11002',
    dob: '27 Jul 1994',
    nationality: 'Indian',
    preferredLanguage: 'Hindi',
    verificationStatus: 'Verified',
    travelStatus: 'Upcoming',
    activeBooking: 'HTL-2941',
    lastTravel: '02 Sep 2026',
    lastTravelSort: '2026-09-02',
    totalTrips: 8,
    completedTrips: 7,
    upcomingTrips: 1,
    preferredMode: 'Air',
    frequentRoute: 'DEL → GOI',
    verificationLevel: 'Demo Level 2',
    verificationDate: '08 Aug 2026',
    trustStatus: 'Active',
    bookings: [
      { id: 'BK-28600', type: 'Hotel',         routeOrProperty: 'Goa — Leela Resort', date: '28 Sep 2026', status: 'Confirmed' },
      { id: 'BK-28601', type: 'Flight',        routeOrProperty: 'DEL → GOI', date: '28 Sep 2026', status: 'Confirmed' },
    ],
    history: [
      { id: 'HE-101', date: '02 Sep 2026', sortDate: '2026-09-02', type: 'Flight', description: 'DEL → GOI', status: 'Completed' },
      { id: 'HE-102', date: '14 Jun 2026', sortDate: '2026-06-14', type: 'Hotel',  description: 'Goa — Leela Resort',    status: 'Completed' },
      { id: 'HE-103', date: '20 Feb 2026', sortDate: '2026-02-20', type: 'Flight', description: 'BOM → DEL', status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10003',
    name: 'Rohan Kapoor',
    email: 'rohan.kapoor@demo.trusttravel',
    phone: '+91 98300 11003',
    dob: '05 Nov 1988',
    nationality: 'Indian',
    preferredLanguage: 'English',
    verificationStatus: 'Verified',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '10 Aug 2026',
    lastTravelSort: '2026-08-10',
    totalTrips: 22,
    completedTrips: 22,
    upcomingTrips: 0,
    preferredMode: 'Air',
    frequentRoute: 'BOM → DEL',
    verificationLevel: 'Demo Level 2',
    verificationDate: '03 Jul 2026',
    trustStatus: 'Active',
    bookings: [],
    history: [
      { id: 'HE-201', date: '10 Aug 2026', sortDate: '2026-08-10', type: 'Flight', description: 'BOM → DEL', status: 'Completed' },
      { id: 'HE-202', date: '15 Jun 2026', sortDate: '2026-06-15', type: 'Hotel',  description: 'Delhi — The Oberoi',    status: 'Completed' },
      { id: 'HE-203', date: '02 Mar 2026', sortDate: '2026-03-02', type: 'Flight', description: 'DEL → BOM', status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10004',
    name: 'Priya Nair',
    email: 'priya.nair@demo.trusttravel',
    phone: '+91 98400 11004',
    dob: '18 Jan 1996',
    nationality: 'Indian',
    preferredLanguage: 'Malayalam',
    verificationStatus: 'Verified',
    travelStatus: 'Active',
    activeBooking: 'FL-4922',
    lastTravel: '20 Sep 2026',
    lastTravelSort: '2026-09-20',
    totalTrips: 6,
    completedTrips: 5,
    upcomingTrips: 1,
    preferredMode: 'Air',
    frequentRoute: 'COK → BOM',
    verificationLevel: 'Demo Level 1',
    verificationDate: '15 Sep 2026',
    trustStatus: 'Active',
    bookings: [
      { id: 'BK-28700', type: 'Flight', routeOrProperty: 'COK → BOM', date: '22 Sep 2026', status: 'Confirmed' },
    ],
    history: [
      { id: 'HE-301', date: '20 Sep 2026', sortDate: '2026-09-20', type: 'Flight', description: 'BOM → COK', status: 'Completed' },
      { id: 'HE-302', date: '04 Jul 2026', sortDate: '2026-07-04', type: 'Hotel',  description: 'Kochi — Casino Hotel',  status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10005',
    name: 'Kabir Malhotra',
    email: 'kabir.malhotra@demo.trusttravel',
    phone: '+91 98500 11005',
    dob: '30 Aug 1985',
    nationality: 'Indian',
    preferredLanguage: 'Punjabi',
    verificationStatus: 'Pending',
    travelStatus: 'Upcoming',
    activeBooking: 'FL-5011',
    lastTravel: '12 Jul 2026',
    lastTravelSort: '2026-07-12',
    totalTrips: 3,
    completedTrips: 2,
    upcomingTrips: 1,
    preferredMode: 'Air',
    frequentRoute: 'DEL → DXB',
    verificationLevel: 'Pending',
    verificationDate: '—',
    trustStatus: 'Pending',
    bookings: [
      { id: 'BK-28800', type: 'Flight + Hotel', routeOrProperty: 'DEL → DXB + Hotel Dubai', date: '01 Oct 2026', status: 'Processing' },
    ],
    history: [
      { id: 'HE-401', date: '12 Jul 2026', sortDate: '2026-07-12', type: 'Flight', description: 'DEL → DXB', status: 'Completed' },
      { id: 'HE-402', date: '10 Apr 2026', sortDate: '2026-04-10', type: 'Hotel',  description: 'Dubai — Atlantis',      status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10006',
    name: 'Ishita Verma',
    email: 'ishita.verma@demo.trusttravel',
    phone: '+91 98600 11006',
    dob: '14 Apr 1992',
    nationality: 'Indian',
    preferredLanguage: 'Hindi',
    verificationStatus: 'Verified',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '28 Aug 2026',
    lastTravelSort: '2026-08-28',
    totalTrips: 11,
    completedTrips: 11,
    upcomingTrips: 0,
    preferredMode: 'Air',
    frequentRoute: 'DEL → BLR',
    verificationLevel: 'Demo Level 2',
    verificationDate: '20 Aug 2026',
    trustStatus: 'Active',
    bookings: [],
    history: [
      { id: 'HE-501', date: '28 Aug 2026', sortDate: '2026-08-28', type: 'Flight', description: 'BLR → DEL', status: 'Completed' },
      { id: 'HE-502', date: '10 Jun 2026', sortDate: '2026-06-10', type: 'Hotel',  description: 'Bengaluru — ITC Gardenia', status: 'Completed' },
      { id: 'HE-503', date: '15 Feb 2026', sortDate: '2026-02-15', type: 'Flight', description: 'DEL → BLR', status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10007',
    name: 'Arjun Rao',
    email: 'arjun.rao@demo.trusttravel',
    phone: '+91 98700 11007',
    dob: '09 Sep 1991',
    nationality: 'Indian',
    preferredLanguage: 'Kannada',
    verificationStatus: 'Pending',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '05 Sep 2026',
    lastTravelSort: '2026-09-05',
    totalTrips: 4,
    completedTrips: 4,
    upcomingTrips: 0,
    preferredMode: 'Air',
    frequentRoute: 'BLR → HYD',
    verificationLevel: 'Pending',
    verificationDate: '—',
    trustStatus: 'Pending',
    bookings: [],
    history: [
      { id: 'HE-601', date: '05 Sep 2026', sortDate: '2026-09-05', type: 'Flight', description: 'HYD → BLR', status: 'Completed' },
      { id: 'HE-602', date: '18 May 2026', sortDate: '2026-05-18', type: 'Hotel',  description: 'Hyderabad — Park Hyatt',   status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10008',
    name: 'Meera Iyer',
    email: 'meera.iyer@demo.trusttravel',
    phone: '+91 98800 11008',
    dob: '22 Dec 1993',
    nationality: 'Indian',
    preferredLanguage: 'Tamil',
    verificationStatus: 'Verified',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '30 Jul 2026',
    lastTravelSort: '2026-07-30',
    totalTrips: 9,
    completedTrips: 9,
    upcomingTrips: 0,
    preferredMode: 'Air',
    frequentRoute: 'MAA → BOM',
    verificationLevel: 'Demo Level 2',
    verificationDate: '25 Jun 2026',
    trustStatus: 'Active',
    bookings: [],
    history: [
      { id: 'HE-701', date: '30 Jul 2026', sortDate: '2026-07-30', type: 'Flight', description: 'BOM → MAA', status: 'Completed' },
      { id: 'HE-702', date: '08 May 2026', sortDate: '2026-05-08', type: 'Hotel',  description: 'Mumbai — Trident Nariman', status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10009',
    name: 'Vihaan Singh',
    email: 'vihaan.singh@demo.trusttravel',
    phone: '+91 98900 11009',
    dob: '03 Feb 1997',
    nationality: 'Indian',
    preferredLanguage: 'Hindi',
    verificationStatus: 'Unverified',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '—',
    lastTravelSort: '1970-01-01',
    totalTrips: 0,
    completedTrips: 0,
    upcomingTrips: 0,
    preferredMode: '—',
    frequentRoute: '—',
    verificationLevel: 'Not Started',
    verificationDate: '—',
    trustStatus: 'Inactive',
    bookings: [],
    history: [],
  },
  {
    travelerId: 'TRV-10010',
    name: 'Sara Khan',
    email: 'sara.khan@demo.trusttravel',
    phone: '+91 99000 11010',
    dob: '16 Jun 1989',
    nationality: 'Indian',
    preferredLanguage: 'Urdu',
    verificationStatus: 'Verified',
    travelStatus: 'Upcoming',
    activeBooking: 'FL-5120',
    lastTravel: '15 Aug 2026',
    lastTravelSort: '2026-08-15',
    totalTrips: 16,
    completedTrips: 15,
    upcomingTrips: 1,
    preferredMode: 'Air',
    frequentRoute: 'BOM → DEL',
    verificationLevel: 'Demo Level 2',
    verificationDate: '01 Aug 2026',
    trustStatus: 'Active',
    bookings: [
      { id: 'BK-28900', type: 'Flight', routeOrProperty: 'BOM → DEL', date: '25 Sep 2026', status: 'Confirmed' },
      { id: 'BK-28901', type: 'Hotel',  routeOrProperty: 'Delhi — The Imperial', date: '25–28 Sep 2026', status: 'Confirmed' },
    ],
    history: [
      { id: 'HE-801', date: '15 Aug 2026', sortDate: '2026-08-15', type: 'Flight', description: 'DEL → BOM', status: 'Completed' },
      { id: 'HE-802', date: '22 May 2026', sortDate: '2026-05-22', type: 'Hotel',  description: 'Mumbai — Taj Mahal Palace', status: 'Completed' },
      { id: 'HE-803', date: '10 Jan 2026', sortDate: '2026-01-10', type: 'Flight', description: 'BOM → DEL', status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10011',
    name: 'Divya Pillai',
    email: 'divya.pillai@demo.trusttravel',
    phone: '+91 99100 11011',
    dob: '28 Oct 1995',
    nationality: 'Indian',
    preferredLanguage: 'Malayalam',
    verificationStatus: 'Pending',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '20 Jun 2026',
    lastTravelSort: '2026-06-20',
    totalTrips: 2,
    completedTrips: 2,
    upcomingTrips: 0,
    preferredMode: 'Air',
    frequentRoute: 'COK → DEL',
    verificationLevel: 'Pending',
    verificationDate: '—',
    trustStatus: 'Pending',
    bookings: [],
    history: [
      { id: 'HE-901', date: '20 Jun 2026', sortDate: '2026-06-20', type: 'Flight', description: 'DEL → COK', status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10012',
    name: 'Siddharth Gupta',
    email: 'siddharth.gupta@demo.trusttravel',
    phone: '+91 99200 11012',
    dob: '11 Mar 1987',
    nationality: 'Indian',
    preferredLanguage: 'Hindi',
    verificationStatus: 'Verified',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '01 Sep 2026',
    lastTravelSort: '2026-09-01',
    totalTrips: 18,
    completedTrips: 18,
    upcomingTrips: 0,
    preferredMode: 'Air',
    frequentRoute: 'DEL → SIN',
    verificationLevel: 'Demo Level 2',
    verificationDate: '10 Jul 2026',
    trustStatus: 'Active',
    bookings: [],
    history: [
      { id: 'HE-1001', date: '01 Sep 2026', sortDate: '2026-09-01', type: 'Flight', description: 'SIN → DEL', status: 'Completed' },
      { id: 'HE-1002', date: '24 Jul 2026', sortDate: '2026-07-24', type: 'Hotel',  description: 'Singapore — Marina Bay Sands', status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10013',
    name: 'Kavya Nair',
    email: 'kavya.nair@demo.trusttravel',
    phone: '+91 99300 11013',
    dob: '07 Aug 1998',
    nationality: 'Indian',
    preferredLanguage: 'Malayalam',
    verificationStatus: 'Unverified',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '—',
    lastTravelSort: '1970-01-01',
    totalTrips: 0,
    completedTrips: 0,
    upcomingTrips: 0,
    preferredMode: '—',
    frequentRoute: '—',
    verificationLevel: 'Not Started',
    verificationDate: '—',
    trustStatus: 'Inactive',
    bookings: [],
    history: [],
  },
  {
    travelerId: 'TRV-10014',
    name: 'Rahul Desai',
    email: 'rahul.desai@demo.trusttravel',
    phone: '+91 99400 11014',
    dob: '25 Jun 1990',
    nationality: 'Indian',
    preferredLanguage: 'Gujarati',
    verificationStatus: 'Verified',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '08 Sep 2026',
    lastTravelSort: '2026-09-08',
    totalTrips: 7,
    completedTrips: 7,
    upcomingTrips: 0,
    preferredMode: 'Air',
    frequentRoute: 'AMD → BOM',
    verificationLevel: 'Demo Level 1',
    verificationDate: '05 Aug 2026',
    trustStatus: 'Active',
    bookings: [],
    history: [
      { id: 'HE-1101', date: '08 Sep 2026', sortDate: '2026-09-08', type: 'Flight', description: 'BOM → AMD', status: 'Completed' },
      { id: 'HE-1102', date: '12 Apr 2026', sortDate: '2026-04-12', type: 'Hotel',  description: 'Ahmedabad — Hyatt Regency', status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10015',
    name: 'Shreya Patel',
    email: 'shreya.patel@demo.trusttravel',
    phone: '+91 99500 11015',
    dob: '19 Dec 1993',
    nationality: 'Indian',
    preferredLanguage: 'Gujarati',
    verificationStatus: 'Pending',
    travelStatus: 'Upcoming',
    activeBooking: 'FL-5200',
    lastTravel: '15 Jun 2026',
    lastTravelSort: '2026-06-15',
    totalTrips: 3,
    completedTrips: 2,
    upcomingTrips: 1,
    preferredMode: 'Air',
    frequentRoute: 'AMD → DEL',
    verificationLevel: 'Pending',
    verificationDate: '—',
    trustStatus: 'Pending',
    bookings: [
      { id: 'BK-29100', type: 'Flight', routeOrProperty: 'AMD → DEL', date: '28 Sep 2026', status: 'Processing' },
    ],
    history: [
      { id: 'HE-1201', date: '15 Jun 2026', sortDate: '2026-06-15', type: 'Flight', description: 'DEL → AMD', status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10016',
    name: 'Aditya Kumar',
    email: 'aditya.kumar@demo.trusttravel',
    phone: '+91 99600 11016',
    dob: '08 Apr 1986',
    nationality: 'Indian',
    preferredLanguage: 'Hindi',
    verificationStatus: 'Verified',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '22 Aug 2026',
    lastTravelSort: '2026-08-22',
    totalTrips: 25,
    completedTrips: 25,
    upcomingTrips: 0,
    preferredMode: 'Air',
    frequentRoute: 'DEL → LHR',
    verificationLevel: 'Demo Level 2',
    verificationDate: '14 Jul 2026',
    trustStatus: 'Active',
    bookings: [],
    history: [
      { id: 'HE-1301', date: '22 Aug 2026', sortDate: '2026-08-22', type: 'Flight', description: 'LHR → DEL', status: 'Completed' },
      { id: 'HE-1302', date: '08 Aug 2026', sortDate: '2026-08-08', type: 'Hotel',  description: 'London — The Shard View Hotel', status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10017',
    name: 'Neha Joshi',
    email: 'neha.joshi@demo.trusttravel',
    phone: '+91 99700 11017',
    dob: '31 Jan 1994',
    nationality: 'Indian',
    preferredLanguage: 'Marathi',
    verificationStatus: 'Unverified',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '—',
    lastTravelSort: '1970-01-01',
    totalTrips: 0,
    completedTrips: 0,
    upcomingTrips: 0,
    preferredMode: '—',
    frequentRoute: '—',
    verificationLevel: 'Not Started',
    verificationDate: '—',
    trustStatus: 'Inactive',
    bookings: [],
    history: [],
  },
  {
    travelerId: 'TRV-10018',
    name: 'Riya Malhotra',
    email: 'riya.malhotra@demo.trusttravel',
    phone: '+91 99800 11018',
    dob: '14 Mar 1999',
    nationality: 'Indian',
    preferredLanguage: 'Hindi',
    verificationStatus: 'Pending',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '10 Sep 2026',
    lastTravelSort: '2026-09-10',
    totalTrips: 1,
    completedTrips: 1,
    upcomingTrips: 0,
    preferredMode: 'Air',
    frequentRoute: 'DEL → JAI',
    verificationLevel: 'Pending',
    verificationDate: '—',
    trustStatus: 'Pending',
    bookings: [],
    history: [
      { id: 'HE-1401', date: '10 Sep 2026', sortDate: '2026-09-10', type: 'Flight', description: 'JAI → DEL', status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10019',
    name: 'Karan Shah',
    email: 'karan.shah@demo.trusttravel',
    phone: '+91 99900 11019',
    dob: '21 Nov 1991',
    nationality: 'Indian',
    preferredLanguage: 'Gujarati',
    verificationStatus: 'Verified',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '14 Sep 2026',
    lastTravelSort: '2026-09-14',
    totalTrips: 13,
    completedTrips: 13,
    upcomingTrips: 0,
    preferredMode: 'Air',
    frequentRoute: 'BOM → SIN',
    verificationLevel: 'Demo Level 2',
    verificationDate: '02 Sep 2026',
    trustStatus: 'Active',
    bookings: [],
    history: [
      { id: 'HE-1501', date: '14 Sep 2026', sortDate: '2026-09-14', type: 'Flight', description: 'SIN → BOM', status: 'Completed' },
      { id: 'HE-1502', date: '30 Jul 2026', sortDate: '2026-07-30', type: 'Hotel',  description: 'Singapore — Four Seasons',    status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10020',
    name: 'Anjali Reddy',
    email: 'anjali.reddy@demo.trusttravel',
    phone: '+91 98000 11020',
    dob: '06 May 1996',
    nationality: 'Indian',
    preferredLanguage: 'Telugu',
    verificationStatus: 'Pending',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '28 Jul 2026',
    lastTravelSort: '2026-07-28',
    totalTrips: 2,
    completedTrips: 2,
    upcomingTrips: 0,
    preferredMode: 'Air',
    frequentRoute: 'HYD → BLR',
    verificationLevel: 'Pending',
    verificationDate: '—',
    trustStatus: 'Pending',
    bookings: [],
    history: [
      { id: 'HE-1601', date: '28 Jul 2026', sortDate: '2026-07-28', type: 'Flight', description: 'BLR → HYD', status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10021',
    name: 'Vikram Rajan',
    email: 'vikram.rajan@demo.trusttravel',
    phone: '+91 97900 11021',
    dob: '15 Sep 1983',
    nationality: 'Indian',
    preferredLanguage: 'Tamil',
    verificationStatus: 'Verified',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '04 Sep 2026',
    lastTravelSort: '2026-09-04',
    totalTrips: 31,
    completedTrips: 31,
    upcomingTrips: 0,
    preferredMode: 'Air',
    frequentRoute: 'MAA → SIN',
    verificationLevel: 'Demo Level 2',
    verificationDate: '20 Jun 2026',
    trustStatus: 'Active',
    bookings: [],
    history: [
      { id: 'HE-1701', date: '04 Sep 2026', sortDate: '2026-09-04', type: 'Flight', description: 'SIN → MAA', status: 'Completed' },
      { id: 'HE-1702', date: '20 Aug 2026', sortDate: '2026-08-20', type: 'Hotel',  description: 'Singapore — Raffles Hotel',   status: 'Completed' },
    ],
  },
  {
    travelerId: 'TRV-10022',
    name: 'Pooja Krishnan',
    email: 'pooja.krishnan@demo.trusttravel',
    phone: '+91 97800 11022',
    dob: '02 Feb 2000',
    nationality: 'Indian',
    preferredLanguage: 'Tamil',
    verificationStatus: 'Unverified',
    travelStatus: 'No Active Trip',
    activeBooking: null,
    lastTravel: '—',
    lastTravelSort: '1970-01-01',
    totalTrips: 0,
    completedTrips: 0,
    upcomingTrips: 0,
    preferredMode: '—',
    frequentRoute: '—',
    verificationLevel: 'Not Started',
    verificationDate: '—',
    trustStatus: 'Inactive',
    bookings: [],
    history: [],
  },
]

// ─── Summary counts (computed from initial data) ─────────────────

export const TRAVELER_SUMMARY = {
  total: INITIAL_TRAVELERS.length,
  verified: INITIAL_TRAVELERS.filter(t => t.verificationStatus === 'Verified').length,
  pending: INITIAL_TRAVELERS.filter(t => t.verificationStatus === 'Pending').length,
  active: INITIAL_TRAVELERS.filter(t => t.travelStatus === 'Active').length,
}

// ─── ID counter for new travelers ────────────────────────────────

export function generateTravelerId(): string {
  const suffix = Math.floor(Math.random() * 9000) + 1000
  return `TRV-NEW-${suffix}`
}
