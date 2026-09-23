import { Search, X } from 'lucide-react'
import type { VerificationStatus, TravelStatus } from '@/lib/traveler-data'

type VerificationFilter = 'All' | VerificationStatus
type TravelStatusFilter = 'All' | TravelStatus

interface TravelerToolbarProps {
  searchQuery: string
  verificationFilter: VerificationFilter
  travelStatusFilter: TravelStatusFilter
  onSearchChange: (q: string) => void
  onVerificationChange: (v: VerificationFilter) => void
  onTravelStatusChange: (s: TravelStatusFilter) => void
  onClearFilters: () => void
  hasActiveFilters: boolean
}

const VERIFICATION_OPTIONS: VerificationFilter[] = ['All', 'Verified', 'Pending', 'Unverified']
const TRAVEL_STATUS_OPTIONS: TravelStatusFilter[] = ['All', 'Active', 'Upcoming', 'No Active Trip']

export default function TravelerToolbar({
  searchQuery,
  verificationFilter,
  travelStatusFilter,
  onSearchChange,
  onVerificationChange,
  onTravelStatusChange,
  onClearFilters,
  hasActiveFilters,
}: TravelerToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
      {/* Search */}
      <div className="relative flex-1 min-w-[200px]">
        <Search
          size={15}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
        />
        <input
          type="text"
          value={searchQuery}
          onChange={e => onSearchChange(e.target.value)}
          placeholder="Search by name, ID, email or phone…"
          aria-label="Search travelers"
          className="w-full pl-9 pr-9 py-2 text-sm border border-slate-200 rounded-lg bg-white
                     text-slate-800 placeholder:text-slate-400
                     focus:outline-none focus:ring-2 focus:ring-brand-300 focus:border-brand-400"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            aria-label="Clear search"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Verification filter */}
      <select
        value={verificationFilter}
        onChange={e => onVerificationChange(e.target.value as VerificationFilter)}
        aria-label="Filter by verification status"
        className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700
                   focus:outline-none focus:ring-2 focus:ring-brand-300 focus:border-brand-400"
      >
        {VERIFICATION_OPTIONS.map(opt => (
          <option key={opt} value={opt}>
            {opt === 'All' ? 'Verification: All' : opt}
          </option>
        ))}
      </select>

      {/* Travel status filter */}
      <select
        value={travelStatusFilter}
        onChange={e => onTravelStatusChange(e.target.value as TravelStatusFilter)}
        aria-label="Filter by travel status"
        className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700
                   focus:outline-none focus:ring-2 focus:ring-brand-300 focus:border-brand-400"
      >
        {TRAVEL_STATUS_OPTIONS.map(opt => (
          <option key={opt} value={opt}>
            {opt === 'All' ? 'Travel Status: All' : opt}
          </option>
        ))}
      </select>

      {/* Clear filters */}
      {hasActiveFilters && (
        <button
          onClick={onClearFilters}
          className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600
                     border border-slate-200 rounded-lg bg-white hover:bg-slate-50
                     hover:text-slate-800 transition-colors"
        >
          <X size={13} />
          Clear
        </button>
      )}
    </div>
  )
}
