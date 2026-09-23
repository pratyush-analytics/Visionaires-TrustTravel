/**
 * TrustTravel — Flight module data
 * Phase 2: Core Travel Booking
 * All flights are SYNTHETIC DEMO DATA only.
 */

export type CabinClass = 'Economy' | 'Business' | 'First'
export type TripType = 'One Way' | 'Round Trip'
export type FlightStops = 'Non-stop' | '1 Stop'

export interface Airport {
  code: string
  city: string
  name: string
}

export interface Flight {
  id: string
  airline: string
  airlineCode: string
  flightNumber: string
  originCode: string
  originCity: string
  destinationCode: string
  destinationCity: string
  departure: string      // "HH:MM"
  arrival: string
  duration: string       // "2h 15m"
  durationMins: number   // for sort
  stops: FlightStops
  stopInfo?: string
  baseFare: number       // total for all travelers (economy)
  taxes: number
  cabinClass: CabinClass
  checkedBaggage: string
  cabinBaggage: string
  refundable: boolean
  seatsAvailable: number
}

export const AIRPORTS: Airport[] = [
  { code: 'DEL', city: 'Delhi',     name: 'Indira Gandhi International Airport' },
  { code: 'BOM', city: 'Mumbai',    name: 'Chhatrapati Shivaji Maharaj Intl' },
  { code: 'BLR', city: 'Bengaluru', name: 'Kempegowda International Airport' },
  { code: 'MAA', city: 'Chennai',   name: 'Chennai International Airport' },
  { code: 'HYD', city: 'Hyderabad', name: 'Rajiv Gandhi International Airport' },
  { code: 'GOI', city: 'Goa',       name: 'Goa International Airport (Dabolim)' },
  { code: 'COK', city: 'Kochi',     name: 'Cochin International Airport' },
  { code: 'JAI', city: 'Jaipur',    name: 'Jaipur International Airport' },
  { code: 'AMD', city: 'Ahmedabad', name: 'Sardar Vallabhbhai Patel Intl' },
  { code: 'CCU', city: 'Kolkata',   name: 'Netaji Subhas Chandra Bose Intl' },
]

// Base fare per adult (Economy), total duration in minutes
const ROUTE_DATA: Record<string, { fare: number; mins: number }> = {
  'DEL-BOM': { fare: 3800, mins: 135 }, 'BOM-DEL': { fare: 3800, mins: 135 },
  'DEL-BLR': { fare: 4200, mins: 165 }, 'BLR-DEL': { fare: 4200, mins: 165 },
  'DEL-HYD': { fare: 4000, mins: 135 }, 'HYD-DEL': { fare: 4000, mins: 135 },
  'DEL-MAA': { fare: 4500, mins: 165 }, 'MAA-DEL': { fare: 4500, mins: 165 },
  'DEL-GOI': { fare: 4800, mins: 180 }, 'GOI-DEL': { fare: 4800, mins: 180 },
  'DEL-COK': { fare: 5200, mins: 210 }, 'COK-DEL': { fare: 5200, mins: 210 },
  'DEL-CCU': { fare: 3500, mins: 150 }, 'CCU-DEL': { fare: 3500, mins: 150 },
  'DEL-JAI': { fare: 2200, mins:  60 }, 'JAI-DEL': { fare: 2200, mins:  60 },
  'DEL-AMD': { fare: 2800, mins:  90 }, 'AMD-DEL': { fare: 2800, mins:  90 },
  'BOM-BLR': { fare: 3200, mins: 105 }, 'BLR-BOM': { fare: 3200, mins: 105 },
  'BOM-HYD': { fare: 3000, mins:  90 }, 'HYD-BOM': { fare: 3000, mins:  90 },
  'BOM-MAA': { fare: 3400, mins: 120 }, 'MAA-BOM': { fare: 3400, mins: 120 },
  'BOM-GOI': { fare: 2800, mins:  55 }, 'GOI-BOM': { fare: 2800, mins:  55 },
  'BOM-COK': { fare: 3600, mins: 135 }, 'COK-BOM': { fare: 3600, mins: 135 },
  'BOM-CCU': { fare: 4000, mins: 165 }, 'CCU-BOM': { fare: 4000, mins: 165 },
  'BLR-HYD': { fare: 2500, mins:  75 }, 'HYD-BLR': { fare: 2500, mins:  75 },
  'BLR-MAA': { fare: 2400, mins:  80 }, 'MAA-BLR': { fare: 2400, mins:  80 },
  'BLR-COK': { fare: 2600, mins: 100 }, 'COK-BLR': { fare: 2600, mins: 100 },
  'MAA-HYD': { fare: 2300, mins:  80 }, 'HYD-MAA': { fare: 2300, mins:  80 },
  'HYD-COK': { fare: 3000, mins: 120 }, 'COK-HYD': { fare: 3000, mins: 120 },
  'CCU-BLR': { fare: 4500, mins: 190 }, 'BLR-CCU': { fare: 4500, mins: 190 },
}

const AIRLINES = [
  { name: 'IndiGo',        code: '6E', nums: ['204', '302', '481', '621', '754', '891'] },
  { name: 'Air India',     code: 'AI', nums: ['101', '445', '562', '678', '812', '923'] },
  { name: 'Vistara',       code: 'UK', nums: ['701', '805', '921', '134', '237', '348'] },
  { name: 'SpiceJet',      code: 'SG', nums: ['151', '264', '388', '495', '611', '728'] },
  { name: 'Akasa Air',     code: 'QP', nums: ['201', '314', '427', '533', '648', '712'] },
  { name: 'Air India Exp.', code: 'IX', nums: ['311', '422', '533', '644', '755', '861'] },
]

interface FlightSlot {
  departure: string
  durationAddMins: number
  stops: FlightStops
  fareMultiplier: number
  refundable: boolean
}

const SLOTS: FlightSlot[] = [
  { departure: '06:00', durationAddMins:   0, stops: 'Non-stop', fareMultiplier: 0.95, refundable: false },
  { departure: '08:30', durationAddMins:   0, stops: 'Non-stop', fareMultiplier: 1.15, refundable: true  },
  { departure: '10:45', durationAddMins:  90, stops: '1 Stop',   fareMultiplier: 0.82, refundable: false },
  { departure: '13:00', durationAddMins:   0, stops: 'Non-stop', fareMultiplier: 1.20, refundable: true  },
  { departure: '16:15', durationAddMins:  75, stops: '1 Stop',   fareMultiplier: 0.78, refundable: false },
  { departure: '19:30', durationAddMins:   0, stops: 'Non-stop', fareMultiplier: 1.05, refundable: false },
]

// Hub airports for stopovers (never same as origin/dest)
const HUBS = ['DEL', 'BOM', 'BLR', 'HYD', 'MAA']

function minsToTime(departure: string, addMins: number): string {
  const [h = 0, m = 0] = departure.split(':').map(Number)
  const total = h * 60 + m + addMins
  const nh = Math.floor(total / 60) % 24
  const nm = total % 60
  return `${nh.toString().padStart(2, '0')}:${nm.toString().padStart(2, '0')}`
}

function minsToLabel(mins: number): string {
  return `${Math.floor(mins / 60)}h ${(mins % 60).toString().padStart(2, '0')}m`
}

const CABIN_MULT: Record<CabinClass, number> = { Economy: 1, Business: 3.2, First: 5.5 }

export function generateFlights(
  originCode: string,
  destCode: string,
  adults: number,
  cabinClass: CabinClass,
): Flight[] {
  const routeKey = `${originCode}-${destCode}`
  const { fare: baseFarePerAdult, mins: baseMins } = ROUTE_DATA[routeKey] ?? { fare: 5000, mins: 120 }
  const cabinMult = CABIN_MULT[cabinClass]

  const originAirport = AIRPORTS.find(a => a.code === originCode)
  const destAirport   = AIRPORTS.find(a => a.code === destCode)
  if (!originAirport || !destAirport) return []

  const stopHubs = HUBS.filter(c => c !== originCode && c !== destCode)

  return SLOTS
    .filter(slot => !(slot.stops === '1 Stop' && baseMins < 90))
    .map((slot, i) => {
      const airline     = AIRLINES[i % AIRLINES.length]!
      const totalMins   = baseMins + slot.durationAddMins
      const arrival     = minsToTime(slot.departure, totalMins)
      const farePerAdult = Math.round(baseFarePerAdult * slot.fareMultiplier * cabinMult)
      const taxPerAdult  = Math.round(farePerAdult * 0.18)
      const stopInfo     = slot.stops === '1 Stop'
        ? `Via ${stopHubs[i % stopHubs.length] ?? 'HYD'}`
        : undefined

      return {
        id:              `${routeKey}-${i}`,
        airline:         airline.name,
        airlineCode:     airline.code,
        flightNumber:    `${airline.code}-${airline.nums[i] ?? '000'}`,
        originCode,
        originCity:      originAirport.city,
        destinationCode: destCode,
        destinationCity: destAirport.city,
        departure:       slot.departure,
        arrival,
        duration:        minsToLabel(totalMins),
        durationMins:    totalMins,
        stops:           slot.stops,
        stopInfo,
        baseFare:        farePerAdult * adults,
        taxes:           taxPerAdult  * adults,
        cabinClass,
        checkedBaggage:  cabinClass === 'Economy' ? '15 kg' : '25 kg',
        cabinBaggage:    '7 kg',
        refundable:      slot.refundable,
        seatsAvailable:  4 + i * 3,
      } satisfies Flight
    })
}
