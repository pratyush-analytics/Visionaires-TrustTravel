import { useState, useRef, useEffect, useCallback } from 'react'
import {
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  MoreHorizontal,
  Eye,
  Pencil,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react'
import type { Traveler, VerificationStatus, TravelStatus } from '@/lib/traveler-data'
import StatusBadge from '@/components/ui/StatusBadge'
import EmptyState from '@/components/ui/EmptyState'

// ─── Types ──────────────────────────────────────────────────────

export type SortField = 'name' | 'travelerId' | 'lastTravel'
export type SortDir = 'asc' | 'desc'

interface TravelerTableProps {
  travelers: Traveler[]
  allCount: number
  page: number
  pageSize: number
  sortField: SortField
  sortDir: SortDir
  onSortChange: (field: SortField) => void
  onPageChange: (page: number) => void
  onViewProfile: (t: Traveler) => void
  onEdit: (t: Traveler) => void
  onClearFilters: () => void
}

// ─── Helpers ─────────────────────────────────────────────────────

function verificationVariant(status: VerificationStatus) {
  switch (status) {
    case 'Verified':   return 'verified' as const
    case 'Pending':    return 'pending' as const
    case 'Unverified': return 'neutral' as const
  }
}

function travelStatusVariant(status: TravelStatus) {
  switch (status) {
    case 'Active':        return 'success' as const
    case 'Upcoming':      return 'info' as const
    case 'No Active Trip': return 'neutral' as const
  }
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

const AVATAR_COLORS = [
  'bg-brand-100 text-brand-700',
  'bg-violet-100 text-violet-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-sky-100 text-sky-700',
]

function avatarColor(id: string): string {
  const idx = id.charCodeAt(id.length - 1) % AVATAR_COLORS.length
  return AVATAR_COLORS[idx] ?? AVATAR_COLORS[0]
}

// ─── Sort header ─────────────────────────────────────────────────

interface SortHeaderProps {
  label: string
  field: SortField
  current: SortField
  dir: SortDir
  onSort: (f: SortField) => void
}

function SortHeader({ label, field, current, dir, onSort }: SortHeaderProps) {
  const isActive = current === field
  return (
    <button
      onClick={() => onSort(field)}
      className="flex items-center gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wide
                 hover:text-slate-700 transition-colors group"
    >
      {label}
      <span className="text-slate-300 group-hover:text-slate-400">
        {isActive ? (
          dir === 'asc' ? <ChevronUp size={13} className="text-brand-500" /> : <ChevronDown size={13} className="text-brand-500" />
        ) : (
          <ChevronsUpDown size={13} />
        )}
      </span>
    </button>
  )
}

// ─── Action menu ─────────────────────────────────────────────────

interface ActionMenuProps {
  traveler: Traveler
  isOpen: boolean
  onOpen: () => void
  onClose: () => void
  onViewProfile: () => void
  onEdit: () => void
}

function ActionMenu({ traveler, isOpen, onOpen, onClose, onViewProfile, onEdit }: ActionMenuProps) {
  const ref = useRef<HTMLDivElement>(null)

  const handleClickOutside = useCallback((e: MouseEvent) => {
    if (ref.current && !ref.current.contains(e.target as Node)) {
      onClose()
    }
  }, [onClose])

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, handleClickOutside])

  const handleCopyId = useCallback(() => {
    navigator.clipboard.writeText(traveler.travelerId).catch(() => { /* clipboard unavailable in demo */ })
    onClose()
  }, [traveler.travelerId, onClose])

  return (
    <div ref={ref} className="relative inline-block">
      <button
        onClick={isOpen ? onClose : onOpen}
        aria-label={`Actions for ${traveler.name}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
      >
        <MoreHorizontal size={16} />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-1 w-44 bg-white border border-slate-200 rounded-lg shadow-lg py-1"
        >
          <button
            role="menuitem"
            onClick={() => { onViewProfile(); onClose() }}
            className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-slate-700
                       hover:bg-slate-50 transition-colors text-left"
          >
            <Eye size={14} className="text-slate-400" />
            View Profile
          </button>
          <button
            role="menuitem"
            onClick={() => { onEdit(); onClose() }}
            className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-slate-700
                       hover:bg-slate-50 transition-colors text-left"
          >
            <Pencil size={14} className="text-slate-400" />
            Edit Traveler
          </button>
          <button
            role="menuitem"
            onClick={() => { onViewProfile(); onClose() }}
            className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-slate-700
                       hover:bg-slate-50 transition-colors text-left"
          >
            <Clock size={14} className="text-slate-400" />
            View Travel History
          </button>
          <div className="border-t border-slate-100 my-1" />
          <button
            role="menuitem"
            onClick={handleCopyId}
            className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-slate-500
                       hover:bg-slate-50 transition-colors text-left"
          >
            <span className="text-[10px] font-mono text-slate-400">ID</span>
            Copy Traveler ID
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Pagination ───────────────────────────────────────────────────

interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onPageChange: (p: number) => void
}

function Pagination({ page, pageSize, total, onPageChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, total)

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
      <p className="text-xs text-slate-500">
        {total === 0 ? 'No results' : `Showing ${start}–${end} of ${total} travelers`}
      </p>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30
                     disabled:pointer-events-none transition-colors"
        >
          <ChevronLeft size={15} />
        </button>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            aria-label={`Page ${p}`}
            aria-current={p === page ? 'page' : undefined}
            className={[
              'w-7 h-7 text-xs rounded-md font-medium transition-colors',
              p === page
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:bg-slate-100',
            ].join(' ')}
          >
            {p}
          </button>
        ))}
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
          className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30
                     disabled:pointer-events-none transition-colors"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  )
}

// ─── Main table ───────────────────────────────────────────────────

export default function TravelerTable({
  travelers,
  allCount,
  page,
  pageSize,
  sortField,
  sortDir,
  onSortChange,
  onPageChange,
  onViewProfile,
  onEdit,
  onClearFilters,
}: TravelerTableProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)

  // Close menu on Escape
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpenMenuId(null)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  if (travelers.length === 0) {
    return (
      <div className="card !p-0 overflow-hidden">
        <EmptyState
          type="empty"
          title="No travelers found"
          description="Try adjusting your search or filters."
        />
        <div className="flex justify-center pb-6">
          <button
            onClick={onClearFilters}
            className="px-4 py-2 text-sm font-medium text-brand-700 border border-brand-200
                       rounded-lg hover:bg-brand-50 transition-colors"
          >
            Clear Filters
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="card !p-0 overflow-hidden">
      {/* Horizontal scroll wrapper */}
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>
                <SortHeader label="Traveler" field="name" current={sortField} dir={sortDir} onSort={onSortChange} />
              </th>
              <th>
                <SortHeader label="Traveler ID" field="travelerId" current={sortField} dir={sortDir} onSort={onSortChange} />
              </th>
              <th>Contact</th>
              <th>Verification</th>
              <th>Travel Status</th>
              <th>Active Booking</th>
              <th>
                <SortHeader label="Last Travel" field="lastTravel" current={sortField} dir={sortDir} onSort={onSortChange} />
              </th>
              <th><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {travelers.map(t => (
              <tr
                key={t.travelerId}
                className="cursor-pointer"
                onClick={() => onViewProfile(t)}
              >
                {/* Traveler cell */}
                <td>
                  <div className="flex items-center gap-3">
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold flex-shrink-0 ${avatarColor(t.travelerId)}`}>
                      {getInitials(t.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{t.name}</p>
                      <p className="text-[11px] text-slate-400 truncate">{t.email}</p>
                    </div>
                  </div>
                </td>

                {/* ID */}
                <td>
                  <span className="font-mono text-xs font-semibold text-brand-700">{t.travelerId}</span>
                </td>

                {/* Contact */}
                <td>
                  <span className="text-xs text-slate-500">{t.phone}</span>
                </td>

                {/* Verification */}
                <td onClick={e => e.stopPropagation()}>
                  <StatusBadge
                    variant={verificationVariant(t.verificationStatus)}
                    label={t.verificationStatus === 'Verified' ? 'Demo Verified' : t.verificationStatus}
                    dot
                  />
                </td>

                {/* Travel status */}
                <td onClick={e => e.stopPropagation()}>
                  <StatusBadge variant={travelStatusVariant(t.travelStatus)} label={t.travelStatus} dot />
                </td>

                {/* Active booking */}
                <td>
                  {t.activeBooking ? (
                    <span className="font-mono text-xs text-slate-700 font-semibold">{t.activeBooking}</span>
                  ) : (
                    <span className="text-slate-300 text-xs">—</span>
                  )}
                </td>

                {/* Last travel */}
                <td>
                  <span className="text-xs text-slate-500">{t.lastTravel}</span>
                </td>

                {/* Actions */}
                <td
                  onClick={e => e.stopPropagation()}
                  className="text-right"
                >
                  <ActionMenu
                    traveler={t}
                    isOpen={openMenuId === t.travelerId}
                    onOpen={() => setOpenMenuId(t.travelerId)}
                    onClose={() => setOpenMenuId(null)}
                    onViewProfile={() => onViewProfile(t)}
                    onEdit={() => onEdit(t)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        page={page}
        pageSize={pageSize}
        total={allCount}
        onPageChange={onPageChange}
      />
    </div>
  )
}
