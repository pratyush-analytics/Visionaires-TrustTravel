import { useState, useMemo, useCallback, useEffect } from 'react'
import { UserPlus, Users } from 'lucide-react'
import type { Traveler, VerificationStatus, TravelStatus } from '@/lib/traveler-data'
import { INITIAL_TRAVELERS } from '@/lib/traveler-data'
import { api } from '@/lib/api'
import type { TravelerFormData } from '@/components/travelers/TravelerFormDialog'
import type { SortField, SortDir } from '@/components/travelers/TravelerTable'
import { ToastContainer } from '@/components/ui/Toast'
import type { ToastData } from '@/components/ui/Toast'
import TravelerSummaryCards from '@/components/travelers/TravelerSummaryCards'
import TravelerToolbar from '@/components/travelers/TravelerToolbar'
import TravelerTable from '@/components/travelers/TravelerTable'
import TravelerDetailsDrawer from '@/components/travelers/TravelerDetailsDrawer'
import TravelerFormDialog from '@/components/travelers/TravelerFormDialog'

// ─── Filter / sort types ─────────────────────────────────────────

type VerificationFilter = 'All' | VerificationStatus
type TravelStatusFilter = 'All' | TravelStatus

const PAGE_SIZE = 10

// ─── Helpers ─────────────────────────────────────────────────────

function sortTravelers(list: Traveler[], field: SortField, dir: SortDir): Traveler[] {
  return [...list].sort((a, b) => {
    let cmp = 0
    switch (field) {
      case 'name':       cmp = a.name.localeCompare(b.name); break
      case 'id':         cmp = a.id.localeCompare(b.id); break
      case 'lastTravel': cmp = a.lastTravelSort.localeCompare(b.lastTravelSort); break
    }
    return dir === 'asc' ? cmp : -cmp
  })
}

function filterTravelers(
  list: Traveler[],
  query: string,
  verification: VerificationFilter,
  travelStatus: TravelStatusFilter,
): Traveler[] {
  const q = query.toLowerCase().trim()
  return list.filter(t => {
    const matchesQuery = !q
      || t.name.toLowerCase().includes(q)
      || t.id.toLowerCase().includes(q)
      || t.email.toLowerCase().includes(q)
      || t.phone.includes(q)

    const matchesVerification =
      verification === 'All' || t.verificationStatus === verification

    const matchesTravelStatus =
      travelStatus === 'All' || t.travelStatus === travelStatus

    return matchesQuery && matchesVerification && matchesTravelStatus
  })
}

function generateToastId(): string {
  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

// ─── Page component ───────────────────────────────────────────────

export default function TravelersPage() {
  // ── Data state ─────────────────────────────────────────────────
const [travelers, setTravelers] = useState<Traveler[]>(INITIAL_TRAVELERS)
const [loading, setLoading] = useState(true)

useEffect(() => {
  let cancelled = false

  async function loadTravelers() {
    try {
      setLoading(true)

      const response = await api.travelers.getAll()

      if (!cancelled && response.data) {
        setTravelers(response.data as Traveler[])
      }
    } catch (error) {
      console.error('Failed to load travelers:', error)
    } finally {
      if (!cancelled) {
        setLoading(false)
      }
    }
  }

  void loadTravelers()

  return () => {
    cancelled = true
  }
}, [])
  // ── Filter/sort state ──────────────────────────────────────────
  const [searchQuery, setSearchQuery]           = useState('')
  const [verificationFilter, setVerificationFilter] = useState<VerificationFilter>('All')
  const [travelStatusFilter, setTravelStatusFilter] = useState<TravelStatusFilter>('All')
  const [sortField, setSortField]               = useState<SortField>('name')
  const [sortDir, setSortDir]                   = useState<SortDir>('asc')
  const [page, setPage]                         = useState(1)

  // ── Drawer state ───────────────────────────────────────────────
  const [selectedTraveler, setSelectedTraveler] = useState<Traveler | null>(null)
  const [drawerOpen, setDrawerOpen]             = useState(false)

  // ── Form dialog state ──────────────────────────────────────────
  const [formOpen, setFormOpen]     = useState(false)
  const [formMode, setFormMode]     = useState<'add' | 'edit'>('add')
  const [formTarget, setFormTarget] = useState<Traveler | null>(null)

  // ── Toast state ────────────────────────────────────────────────
  const [toasts, setToasts] = useState<ToastData[]>([])

  const pushToast = useCallback((message: string, type: ToastData['type']) => {
    const id = generateToastId()
    setToasts(prev => [...prev, { id, message, type }])
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  // ── Derived filtered/sorted/paginated data ─────────────────────
  const filtered = useMemo(
    () => filterTravelers(travelers, searchQuery, verificationFilter, travelStatusFilter),
    [travelers, searchQuery, verificationFilter, travelStatusFilter],
  )

  const sorted = useMemo(
    () => sortTravelers(filtered, sortField, sortDir),
    [filtered, sortField, sortDir],
  )

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return sorted.slice(start, start + PAGE_SIZE)
  }, [sorted, page])

  // ── Summary counts ─────────────────────────────────────────────
  const summaryStats = useMemo(() => ({
    total:    travelers.length,
    verified: travelers.filter(t => t.verificationStatus === 'Verified').length,
    pending:  travelers.filter(t => t.verificationStatus === 'Pending').length,
    active:   travelers.filter(t => t.travelStatus === 'Active').length,
  }), [travelers])

  const hasActiveFilters = searchQuery !== '' || verificationFilter !== 'All' || travelStatusFilter !== 'All'

  // ── Handlers ──────────────────────────────────────────────────

  function handleSortChange(field: SortField) {
    if (field === sortField) {
      setSortDir(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('asc')
    }
    setPage(1)
  }

  function handleSearchChange(q: string) {
    setSearchQuery(q)
    setPage(1)
  }

  function handleVerificationChange(v: VerificationFilter) {
    setVerificationFilter(v)
    setPage(1)
  }

  function handleTravelStatusChange(s: TravelStatusFilter) {
    setTravelStatusFilter(s)
    setPage(1)
  }

  function handleClearFilters() {
    setSearchQuery('')
    setVerificationFilter('All')
    setTravelStatusFilter('All')
    setPage(1)
  }

  function handleViewProfile(t: Traveler) {
    setSelectedTraveler(t)
    setDrawerOpen(true)
  }

  function handleEdit(t: Traveler) {
    setFormTarget(t)
    setFormMode('edit')
    setFormOpen(true)
  }

  function handleOpenAdd() {
    setFormTarget(null)
    setFormMode('add')
    setFormOpen(true)
  }

  async function handleFormSubmit(
  data: TravelerFormData,
  id: string,
  isEdit: boolean,
) {
  const today = new Date()

  try {
    if (isEdit) {
      const response = await api.travelers.update(id, {
        name: data.name,
        email: data.email,
        phone: data.phone,
        nationality: data.nationality,
        dateOfBirth: data.dob,
      })

      if (response.data) {
        const updatedTraveler = response.data as Traveler

        setTravelers(prev =>
          prev.map(t =>
            t.id === id
              ? {
                  ...t,
                  ...updatedTraveler,
                  name: data.name,
                  email: data.email,
                  phone: data.phone,
                  dob: data.dob,
                  nationality: data.nationality,
                  preferredLanguage: data.preferredLanguage,
                  docRef: data.docRef || undefined,
                }
              : t,
          ),
        )

        if (selectedTraveler?.id === id) {
          setSelectedTraveler(prev =>
            prev
              ? {
                  ...prev,
                  ...updatedTraveler,
                  name: data.name,
                  email: data.email,
                  phone: data.phone,
                  dob: data.dob,
                  nationality: data.nationality,
                  preferredLanguage: data.preferredLanguage,
                  docRef: data.docRef || undefined,
                }
              : prev,
          )
        }
      }

      pushToast(`${data.name} updated successfully.`, 'success')
      return
    }

    const travelerId = id || `TRV-${Date.now()}`

    const response = await api.travelers.create({
      travelerId,
      name: data.name,
      email: data.email,
      phone: data.phone,
      nationality: data.nationality,
      dateOfBirth: data.dob,
      verificationStatus: 'PENDING',
      travelStatus: 'UPCOMING',
      trustScore: 0,
    })

    if (!response.data) {
      throw new Error('Traveler was not returned by the API')
    }

    const createdTraveler = response.data as Traveler

    const newTraveler: Traveler = {
      ...createdTraveler,
      id: travelerId,
      name: data.name,
      email: data.email,
      phone: data.phone,
      dob: data.dob,
      nationality: data.nationality,
      preferredLanguage: data.preferredLanguage,
      docRef: data.docRef || undefined,
      verificationStatus: 'Pending',
      travelStatus: 'No Active Trip',
      activeBooking: null,
      lastTravel: '—',
      lastTravelSort: today.toISOString().split('T')[0],
      totalTrips: 0,
      completedTrips: 0,
      upcomingTrips: 0,
      preferredMode: '—',
      frequentRoute: '—',
      verificationLevel: 'Pending',
      verificationDate: `${today.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })} (Demo)`,
      trustStatus: 'Pending',
      bookings: [],
      history: [],
    }

    setTravelers(prev => [newTraveler, ...prev])

    pushToast(
      `${data.name} added successfully and saved to the database.`,
      'success',
    )
  } catch (error) {
    console.error('Traveler save failed:', error)

    pushToast(
      error instanceof Error
        ? error.message
        : 'Failed to save traveler.',
      'error',
    )
  }
}

  // ─── Render ───────────────────────────────────────────────────

  return (
    <div className="px-4 sm:px-5 lg:px-7 py-6 max-w-screen-2xl mx-auto space-y-5">

      {/* ── Page header ───────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex-shrink-0">
            <Users size={20} className="text-brand-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 leading-tight">Travelers</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage traveler profiles, verification status, and connected travel activity.
            </p>
          </div>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white
                     bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors flex-shrink-0
                     shadow-sm"
        >
          <UserPlus size={15} />
          Add Traveler
        </button>
      </div>

      {/* ── Summary cards ─────────────────────────────────── */}
{loading && (
  <div className="text-xs text-slate-400">
    Syncing traveler records from TrustTravel database...
  </div>
)}
      <TravelerSummaryCards
        total={summaryStats.total}
        verified={summaryStats.verified}
        pending={summaryStats.pending}
        active={summaryStats.active}
      />

      {/* ── Toolbar ───────────────────────────────────────── */}
      <TravelerToolbar
        searchQuery={searchQuery}
        verificationFilter={verificationFilter}
        travelStatusFilter={travelStatusFilter}
        onSearchChange={handleSearchChange}
        onVerificationChange={handleVerificationChange}
        onTravelStatusChange={handleTravelStatusChange}
        onClearFilters={handleClearFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {/* ── Table ─────────────────────────────────────────── */}
      <TravelerTable
        travelers={paginated}
        allCount={filtered.length}
        page={page}
        pageSize={PAGE_SIZE}
        sortField={sortField}
        sortDir={sortDir}
        onSortChange={handleSortChange}
        onPageChange={setPage}
        onViewProfile={handleViewProfile}
        onEdit={handleEdit}
        onClearFilters={handleClearFilters}
      />

      {/* ── Footer note ───────────────────────────────────── */}
      <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-200">
        TrustTravel · Phase 3: Traveler Management · All traveler records are synthetic demo data only.
      </div>

      {/* ── Details Drawer ────────────────────────────────── */}
      <TravelerDetailsDrawer
        traveler={selectedTraveler}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onEdit={handleEdit}
      />

      {/* ── Add / Edit dialog ─────────────────────────────── */}
      <TravelerFormDialog
        open={formOpen}
        mode={formMode}
        traveler={formTarget}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
      />

      {/* ── Toast notifications ───────────────────────────── */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
