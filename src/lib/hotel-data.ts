/**
 * TrustTravel — Hotel module data
 * Phase 2: Core Travel Booking
 * All hotels are SYNTHETIC DEMO DATA only.
 */

export type PropertyType = 'Hotel' | 'Resort' | 'Boutique' | 'Business'
export type RoomType = 'Standard' | 'Deluxe' | 'Suite' | 'Studio'

export interface HotelRoom {
  type: RoomType
  pricePerNight: number
  maxGuests: number
  description: string
}

export interface Hotel {
  id: string
  name: string
  city: string
  location: string       // neighbourhood / area
  rating: number         // 3-5
  reviewCount: number
  propertyType: PropertyType
  amenities: string[]
  rooms: HotelRoom[]
  available: boolean
  highlight: string      // one-liner tagline
}

// ─── Synthetic hotel inventory ───────────────────────────────────

export const HOTELS: Hotel[] = [
  // ── Delhi ──────────────────────────────────────────────────────
  {
    id: 'H-DEL-001',
    name: 'The Imperial',
    city: 'Delhi',
    location: 'Janpath, Connaught Place',
    rating: 5,
    reviewCount: 2341,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Restaurant', 'WiFi', 'Valet', 'Bar'],
    rooms: [
      { type: 'Deluxe', pricePerNight: 14500, maxGuests: 2, description: 'Colonial-era elegance with garden views' },
      { type: 'Suite',  pricePerNight: 26000, maxGuests: 3, description: 'Imperial Suite with butler service' },
    ],
    available: true,
    highlight: 'Iconic heritage hotel in the heart of New Delhi',
  },
  {
    id: 'H-DEL-002',
    name: 'Taj Mahal Hotel',
    city: 'Delhi',
    location: 'Mansingh Road, Lutyens Delhi',
    rating: 5,
    reviewCount: 3128,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Multiple Restaurants', 'WiFi', 'Concierge'],
    rooms: [
      { type: 'Standard', pricePerNight:  9800, maxGuests: 2, description: 'Elegant room with city views' },
      { type: 'Deluxe',   pricePerNight: 14200, maxGuests: 2, description: 'Larger room with upgraded amenities' },
      { type: 'Suite',    pricePerNight: 28500, maxGuests: 4, description: 'Presidential suite with panoramic views' },
    ],
    available: true,
    highlight: 'Landmark luxury hotel with world-class dining',
  },
  {
    id: 'H-DEL-003',
    name: 'The Leela Palace',
    city: 'Delhi',
    location: 'Diplomatic Enclave, Chanakyapuri',
    rating: 5,
    reviewCount: 1987,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Restaurant', 'WiFi', 'Bar', 'Valet'],
    rooms: [
      { type: 'Deluxe', pricePerNight: 16000, maxGuests: 2, description: 'Opulent room with garden terrace' },
      { type: 'Suite',  pricePerNight: 32000, maxGuests: 3, description: 'Royal suite with private dining' },
    ],
    available: true,
    highlight: 'Palace-style luxury in the diplomatic heart of Delhi',
  },
  {
    id: 'H-DEL-004',
    name: 'Hyatt Regency Delhi',
    city: 'Delhi',
    location: 'Bhikaji Cama Place, Ring Road',
    rating: 4,
    reviewCount: 2554,
    propertyType: 'Business',
    amenities: ['Pool', 'Gym', 'Restaurant', 'WiFi', 'Business Centre', 'Parking'],
    rooms: [
      { type: 'Standard', pricePerNight: 6500, maxGuests: 2, description: 'Contemporary room with city view' },
      { type: 'Deluxe',   pricePerNight: 9200, maxGuests: 2, description: 'Spacious with club lounge access' },
    ],
    available: true,
    highlight: 'Modern business hotel with excellent connectivity',
  },

  // ── Mumbai ─────────────────────────────────────────────────────
  {
    id: 'H-BOM-001',
    name: 'Taj Mahal Palace',
    city: 'Mumbai',
    location: 'Apollo Bunder, Colaba',
    rating: 5,
    reviewCount: 4102,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Multiple Restaurants', 'WiFi', 'Sea View', 'Valet'],
    rooms: [
      { type: 'Deluxe', pricePerNight: 18500, maxGuests: 2, description: 'Heritage wing with harbour views' },
      { type: 'Suite',  pricePerNight: 38000, maxGuests: 3, description: 'Taj Suite facing the Gateway of India' },
    ],
    available: true,
    highlight: 'Iconic heritage landmark facing the Gateway of India',
  },
  {
    id: 'H-BOM-002',
    name: 'The Oberoi',
    city: 'Mumbai',
    location: 'Nariman Point, Marine Drive',
    rating: 5,
    reviewCount: 2867,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Restaurant', 'WiFi', 'Sea View'],
    rooms: [
      { type: 'Standard', pricePerNight: 13000, maxGuests: 2, description: 'Elegant room with sea/city view' },
      { type: 'Suite',    pricePerNight: 28000, maxGuests: 3, description: 'Luxury suite with Arabian Sea panorama' },
    ],
    available: true,
    highlight: 'Contemporary luxury overlooking the Arabian Sea',
  },
  {
    id: 'H-BOM-003',
    name: 'JW Marriott Mumbai',
    city: 'Mumbai',
    location: 'Juhu Beach, Santacruz',
    rating: 5,
    reviewCount: 3211,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Multiple Restaurants', 'WiFi', 'Beach Access'],
    rooms: [
      { type: 'Standard', pricePerNight:  9500, maxGuests: 2, description: 'Deluxe room with pool or garden view' },
      { type: 'Deluxe',   pricePerNight: 13500, maxGuests: 2, description: 'Ocean view room with king bed' },
    ],
    available: true,
    highlight: 'Beachfront luxury hotel with award-winning dining',
  },
  {
    id: 'H-BOM-004',
    name: 'ITC Grand Central',
    city: 'Mumbai',
    location: 'Parel, Central Mumbai',
    rating: 4,
    reviewCount: 1876,
    propertyType: 'Business',
    amenities: ['Pool', 'Gym', 'Restaurant', 'WiFi', 'Business Centre'],
    rooms: [
      { type: 'Standard', pricePerNight: 7200, maxGuests: 2, description: 'Comfortable room in the business hub' },
      { type: 'Suite',    pricePerNight: 18000, maxGuests: 3, description: 'Executive suite with panoramic views' },
    ],
    available: true,
    highlight: 'Business-focused luxury in central Mumbai',
  },

  // ── Bengaluru ──────────────────────────────────────────────────
  {
    id: 'H-BLR-001',
    name: 'ITC Gardenia',
    city: 'Bengaluru',
    location: 'Residency Road, Central Bengaluru',
    rating: 5,
    reviewCount: 2134,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Restaurant', 'WiFi', 'Bar'],
    rooms: [
      { type: 'Deluxe', pricePerNight: 11000, maxGuests: 2, description: 'Garden-view room with premium amenities' },
      { type: 'Suite',  pricePerNight: 22000, maxGuests: 3, description: 'Signature suite with butler service' },
    ],
    available: true,
    highlight: 'LEED Platinum hotel in the garden city',
  },
  {
    id: 'H-BLR-002',
    name: 'The Leela Palace Bengaluru',
    city: 'Bengaluru',
    location: 'Old Airport Road',
    rating: 5,
    reviewCount: 1788,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Restaurant', 'WiFi', 'Valet'],
    rooms: [
      { type: 'Standard', pricePerNight:  9000, maxGuests: 2, description: 'Contemporary luxury room' },
      { type: 'Suite',    pricePerNight: 24000, maxGuests: 3, description: 'Royal suite with palace-inspired décor' },
    ],
    available: true,
    highlight: 'Palace-inspired luxury hotel near the tech corridor',
  },
  {
    id: 'H-BLR-003',
    name: 'Marriott Hotel Whitefield',
    city: 'Bengaluru',
    location: 'ITPL, Whitefield',
    rating: 4,
    reviewCount: 2891,
    propertyType: 'Business',
    amenities: ['Pool', 'Gym', 'Restaurant', 'WiFi', 'Business Centre', 'EV Charging'],
    rooms: [
      { type: 'Standard', pricePerNight: 5800, maxGuests: 2, description: 'Smart room in tech-park proximity' },
      { type: 'Deluxe',   pricePerNight: 8500, maxGuests: 2, description: 'Club-access room with city views' },
    ],
    available: true,
    highlight: 'Tech-corridor business hotel with modern amenities',
  },

  // ── Goa ────────────────────────────────────────────────────────
  {
    id: 'H-GOI-001',
    name: 'Taj Exotica Resort & Spa',
    city: 'Goa',
    location: 'Benaulim, South Goa',
    rating: 5,
    reviewCount: 3456,
    propertyType: 'Resort',
    amenities: ['Private Beach', 'Pool', 'Spa', 'Gym', 'Restaurant', 'WiFi', 'Water Sports'],
    rooms: [
      { type: 'Deluxe', pricePerNight: 16000, maxGuests: 2, description: 'Garden view villa with private terrace' },
      { type: 'Suite',  pricePerNight: 32000, maxGuests: 3, description: 'Beachfront suite with plunge pool' },
    ],
    available: true,
    highlight: 'Beachfront resort with private beach on the Arabian Sea',
  },
  {
    id: 'H-GOI-002',
    name: 'Marriott Resort & Spa',
    city: 'Goa',
    location: 'Miramar Beach, North Goa',
    rating: 5,
    reviewCount: 2987,
    propertyType: 'Resort',
    amenities: ['Pool', 'Spa', 'Gym', 'Restaurant', 'WiFi', 'Beach Access', 'Bar'],
    rooms: [
      { type: 'Standard', pricePerNight:  9500, maxGuests: 2, description: 'Sea-view room with balcony' },
      { type: 'Deluxe',   pricePerNight: 14500, maxGuests: 2, description: 'Pool-facing room with premium view' },
    ],
    available: true,
    highlight: 'Scenic beachfront resort with world-class spa',
  },
  {
    id: 'H-GOI-003',
    name: 'The Leela Goa',
    city: 'Goa',
    location: 'Mobor, South Goa',
    rating: 5,
    reviewCount: 2211,
    propertyType: 'Resort',
    amenities: ['Lagoon Pool', 'Spa', 'Gym', 'Multiple Restaurants', 'WiFi', 'Water Sports', 'Kids Club'],
    rooms: [
      { type: 'Deluxe', pricePerNight: 18000, maxGuests: 2, description: 'Lagoon-view room with private sit-out' },
      { type: 'Suite',  pricePerNight: 36000, maxGuests: 4, description: 'Villa with plunge pool and lagoon access' },
    ],
    available: true,
    highlight: 'Palm-lined lagoon resort on the Mobor beach peninsula',
  },

  // ── Hyderabad ──────────────────────────────────────────────────
  {
    id: 'H-HYD-001',
    name: 'Park Hyatt Hyderabad',
    city: 'Hyderabad',
    location: 'Banjara Hills',
    rating: 5,
    reviewCount: 1934,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Restaurant', 'WiFi', 'Bar', 'Valet'],
    rooms: [
      { type: 'Deluxe', pricePerNight: 10500, maxGuests: 2, description: 'Contemporary room with hill views' },
      { type: 'Suite',  pricePerNight: 22000, maxGuests: 3, description: 'Park Suite with private terrace' },
    ],
    available: true,
    highlight: 'Sophisticated luxury in the upscale Banjara Hills',
  },
  {
    id: 'H-HYD-002',
    name: 'Taj Falaknuma Palace',
    city: 'Hyderabad',
    location: 'Falaknuma, Old City',
    rating: 5,
    reviewCount: 2765,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Fine Dining', 'WiFi', 'Heritage Tours', 'Valet'],
    rooms: [
      { type: 'Deluxe', pricePerNight: 24000, maxGuests: 2, description: 'Palace room with antique furnishings' },
      { type: 'Suite',  pricePerNight: 48000, maxGuests: 3, description: 'Royal suite in a restored Nizam\'s palace' },
    ],
    available: true,
    highlight: 'A 19th-century palace restored to Nizam-era grandeur',
  },

  // ── Chennai ────────────────────────────────────────────────────
  {
    id: 'H-MAA-001',
    name: 'ITC Grand Chola',
    city: 'Chennai',
    location: 'Mount Road, Anna Salai',
    rating: 5,
    reviewCount: 2445,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Multiple Restaurants', 'WiFi', 'Bar', 'Convention Centre'],
    rooms: [
      { type: 'Deluxe', pricePerNight: 12000, maxGuests: 2, description: 'Chola-inspired luxury room with city view' },
      { type: 'Suite',  pricePerNight: 26000, maxGuests: 3, description: 'Grand suite with panoramic views' },
    ],
    available: true,
    highlight: 'South India\'s largest luxury hotel inspired by Chola architecture',
  },
  {
    id: 'H-MAA-002',
    name: 'Taj Coromandel',
    city: 'Chennai',
    location: 'Nungambakkam',
    rating: 5,
    reviewCount: 1876,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Restaurant', 'WiFi', 'Business Centre'],
    rooms: [
      { type: 'Standard', pricePerNight: 8500, maxGuests: 2, description: 'Classic luxury room with contemporary design' },
      { type: 'Suite',    pricePerNight: 19000, maxGuests: 3, description: 'Coromandel suite with opulent décor' },
    ],
    available: true,
    highlight: 'Classic Chennai landmark with heritage elegance',
  },

  // ── Kochi ──────────────────────────────────────────────────────
  {
    id: 'H-COK-001',
    name: 'Casino Hotel',
    city: 'Kochi',
    location: 'Willingdon Island',
    rating: 4,
    reviewCount: 1654,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Gym', 'Restaurant', 'WiFi', 'Marina', 'Backwater Views'],
    rooms: [
      { type: 'Standard', pricePerNight: 5500, maxGuests: 2, description: 'Waterfront room with backwater views' },
      { type: 'Suite',    pricePerNight: 12000, maxGuests: 3, description: 'Suite with private deck on the lagoon' },
    ],
    available: true,
    highlight: 'Elegant hotel on a private island with backwater views',
  },
  {
    id: 'H-COK-002',
    name: 'Taj Malabar Resort & Spa',
    city: 'Kochi',
    location: 'Willingdon Island',
    rating: 5,
    reviewCount: 2102,
    propertyType: 'Resort',
    amenities: ['Pool', 'Spa', 'Gym', 'Restaurant', 'WiFi', 'Backwater Cruise', 'Ayurveda'],
    rooms: [
      { type: 'Deluxe', pricePerNight:  9800, maxGuests: 2, description: 'Heritage-wing room with harbour views' },
      { type: 'Suite',  pricePerNight: 21000, maxGuests: 3, description: 'Suite with private verandah on the bay' },
    ],
    available: true,
    highlight: 'Historic resort overlooking the majestic Kochi harbour',
  },

  // ── Jaipur ─────────────────────────────────────────────────────
  {
    id: 'H-JAI-001',
    name: 'Rambagh Palace',
    city: 'Jaipur',
    location: 'Bhawani Singh Road',
    rating: 5,
    reviewCount: 3145,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Multiple Restaurants', 'WiFi', 'Polo Grounds', 'Heritage Tours'],
    rooms: [
      { type: 'Deluxe', pricePerNight: 22000, maxGuests: 2, description: 'Royal room with Mughal garden views' },
      { type: 'Suite',  pricePerNight: 48000, maxGuests: 3, description: 'Maharaja suite in the palace wing' },
    ],
    available: true,
    highlight: 'The jewel of Jaipur — a palace hotel of the Maharajas',
  },
  {
    id: 'H-JAI-002',
    name: 'ITC Rajputana',
    city: 'Jaipur',
    location: 'Statue Circle, C-Scheme',
    rating: 4,
    reviewCount: 1987,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Restaurant', 'WiFi', 'Banquet'],
    rooms: [
      { type: 'Standard', pricePerNight: 6500, maxGuests: 2, description: 'Rajputana-inspired contemporary room' },
      { type: 'Suite',    pricePerNight: 15000, maxGuests: 3, description: 'Suite with fort views and courtyard access' },
    ],
    available: true,
    highlight: 'Rajput-inspired luxury hotel in the Pink City',
  },

  // ── Ahmedabad ──────────────────────────────────────────────────
  {
    id: 'H-AMD-001',
    name: 'Hyatt Regency Ahmedabad',
    city: 'Ahmedabad',
    location: 'Opposite Iskon Temple, SG Highway',
    rating: 5,
    reviewCount: 1544,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Restaurant', 'WiFi', 'Business Centre'],
    rooms: [
      { type: 'Standard', pricePerNight: 6800, maxGuests: 2, description: 'Modern room with SG highway views' },
      { type: 'Suite',    pricePerNight: 16000, maxGuests: 3, description: 'Regency suite with city skyline views' },
    ],
    available: true,
    highlight: 'Premium hospitality in Gujarat\'s commercial capital',
  },

  // ── Kolkata ────────────────────────────────────────────────────
  {
    id: 'H-CCU-001',
    name: 'The Oberoi Grand',
    city: 'Kolkata',
    location: 'Jawaharlal Nehru Road',
    rating: 5,
    reviewCount: 2234,
    propertyType: 'Hotel',
    amenities: ['Pool', 'Spa', 'Gym', 'Restaurant', 'WiFi', 'Heritage Architecture', 'Bar'],
    rooms: [
      { type: 'Deluxe', pricePerNight: 12500, maxGuests: 2, description: 'Heritage room with colonial-era grandeur' },
      { type: 'Suite',  pricePerNight: 28000, maxGuests: 3, description: 'Oberoi suite with Victoria Memorial views' },
    ],
    available: true,
    highlight: 'Colonial-era grande dame hotel in the heart of Kolkata',
  },
]

// ─── Helpers ─────────────────────────────────────────────────────

export const HOTEL_CITIES = [...new Set(HOTELS.map(h => h.city))].sort()

export function getHotelsByCity(city: string): Hotel[] {
  return HOTELS.filter(h => h.city === city)
}

export function calcHotelTotal(pricePerNight: number, nights: number, rooms: number): {
  roomCharge: number
  taxes: number
  total: number
} {
  const roomCharge = pricePerNight * nights * rooms
  const taxes = Math.round(roomCharge * 0.18)
  return { roomCharge, taxes, total: roomCharge + taxes }
}
