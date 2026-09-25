import { useState, useEffect } from 'react'
import {
  X,
  Shield,
  ShieldCheck,
  ShieldAlert,
  User,
  Plane,
  BookOpen,
  Clock,
  Pencil,
} from 'lucide-react'
import type { Traveler, VerificationStatus, TravelStatus } from '@/lib/traveler-data'
import StatusBadge from '@/components/ui/StatusBadge'
import TravelerBookings from './TravelerBookings'
import TravelerTravelHistory from './TravelerTravelHistory'

// ─── Helpers ─────────────────────────────────────────────────────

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

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0] ?? '').join('').toUpperCase().slice(0, 2)
}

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

function TrustIcon({ status }: { status: VerificationStatus }) {
  switch (status) {
    case 'Verified':   return <ShieldCheck size={18} className="text-emerald-500" />
    case 'Pending':    return <ShieldAlert size={18} className="text-amber-500" />
    case 'Unverified': return <Shield size={18} className="text-slate-400" />
  }
}

type DrawerTab = 'profile' | 'bookings' | 'history'

// ─── Section separator ────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-3">
      {children}
    </p>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 border-b border-slate-100 last:border-0">
      <span className="text-xs text-slate-500 flex-shrink-0 w-36">{label}</span>
      <span className="text-xs text-slate-800 font-medium text-right break-all">{value}</span>
    </div>
  )
}

// ─── Tab button ───────────────────────────────────────────────────

interface TabButtonProps {
  tab: DrawerTab
  current: DrawerTab
  icon: React.ReactNode
  label: string
  onSelect: (t: DrawerTab) => void
}

function TabButton({ tab, current, icon, label, onSelect }: TabButtonProps) {
  const isActive = tab === current
  return (
    <button
      onClick={() => onSelect(tab)}
      aria-selected={isActive}
      role="tab"
      className={[
        'flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors',
        isActive
          ? 'border-brand-500 text-brand-700'
          : 'border-transparent text-slate-500 hover:text-slate-700',
      ].join(' ')}
    >
      {icon}
      {label}
    </button>
  )
}

// ─── Verification progress bar ────────────────────────────────────

function VerificationProgress({ status }: { status: VerificationStatus }) {
  const steps = ['Registered', 'Documents', 'Verified']
  const stepsDone = status === 'Verified' ? 3 : status === 'Pending' ? 1 : 0

  return (
    <div className="flex items-center gap-2 mt-2">
      {steps.map((step, i) => (
        <div key={step} className="flex items-center gap-2 flex-1">
          <div className="flex flex-col items-center gap-1 flex-1">
            <div
              className={[
                'w-full h-1.5 rounded-full',
                i < stepsDone ? 'bg-emerald-400' : i === stepsDone && status === 'Pending' ? 'bg-amber-300' : 'bg-slate-200',
              ].join(' ')}
            />
            <span className="text-[9px] text-slate-400 text-center leading-tight">{step}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Props & Component ────────────────────────────────────────────

interface TravelerDetailsDrawerProps {
  traveler: Traveler | null
  open: boolean
  onClose: () => void
  onEdit: (t: Traveler) => void
}

export default function TravelerDetailsDrawer({
  traveler,
  open,
  onClose,
  onEdit,
}: TravelerDetailsDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>('profile')

  // Close on Escape
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && open) onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  // Reset tab when traveler changes
  useEffect(() => {
    setActiveTab('profile')
  }, [traveler?.travelerId])

  if (!traveler) return null

  return (
    <>
      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/30"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Drawer panel */}
      <aside
        aria-label={`${traveler.name} profile`}
        aria-modal="true"
        role="dialog"
        className={[
          'fixed top-0 right-0 z-40 h-full w-full max-w-md bg-white shadow-xl',
          'flex flex-col transform transition-transform duration-250 ease-in-out',
          open ? 'translate-x-0' : 'translate-x-full',
        ].join(' ')}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-5 pt-5 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className={`flex items-center justify-center w-11 h-11 rounded-full text-sm font-bold flex-shrink-0 ${avatarColor(traveler.travelerId)}`}>
              {getInitials(traveler.name)}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 leading-tight">{traveler.name}</h2>
              <p className="text-xs font-mono text-brand-600 mt-0.5">{traveler.travelerId}</p>
              <div className="flex items-center gap-2 mt-1">
                <StatusBadge
                  variant={verificationVariant(traveler.verificationStatus)}
                  label={traveler.verificationStatus === 'Verified' ? 'Demo Verified' : traveler.verificationStatus}
                  dot
                />
                <StatusBadge
                  variant={travelStatusVariant(traveler.travelStatus)}
                  label={traveler.travelStatus}
                />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onEdit(traveler)}
              aria-label="Edit traveler"
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <Pencil size={15} />
            </button>
            <button
              onClick={onClose}
              aria-label="Close profile"
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div role="tablist" className="flex border-b border-slate-200 px-3">
          <TabButton tab="profile"   current={activeTab} icon={<User size={13} />}      label="Profile"  onSelect={setActiveTab} />
          <TabButton tab="bookings"  current={activeTab} icon={<Plane size={13} />}     label={`Bookings (${traveler.bookings.length})`} onSelect={setActiveTab} />
          <TabButton tab="history"   current={activeTab} icon={<Clock size={13} />}     label={`History (${traveler.history.length})`}   onSelect={setActiveTab} />
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">

          {/* ── Profile tab ────────────────────────────────── */}
          {activeTab === 'profile' && (
            <>
              {/* Personal Information */}
              <div>
                <SectionLabel>Personal Information</SectionLabel>
                <div>
                  <InfoRow label="Full Name"          value={traveler.name} />
                  <InfoRow label="Email"              value={traveler.email} />
                  <InfoRow label="Phone"              value={traveler.phone} />
                  <InfoRow label="Date of Birth"      value={traveler.dob} />
                  <InfoRow label="Nationality"        value={traveler.nationality} />
                  <InfoRow label="Preferred Language" value={traveler.preferredLanguage} />
                  {traveler.docRef && (
                    <InfoRow label="Doc Reference (Demo)" value={traveler.docRef} />
                  )}
                </div>
              </div>

              {/* Trust & Verification */}
              <div>
                <SectionLabel>Trust &amp; Verification</SectionLabel>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrustIcon status={traveler.verificationStatus} />
                      <span className="text-sm font-semibold text-slate-800">Identity Status</span>
                    </div>
                    <StatusBadge
                      variant={verificationVariant(traveler.verificationStatus)}
                      label={traveler.verificationStatus === 'Verified' ? 'Demo Verified' : traveler.verificationStatus}
                    />
                  </div>
                  <VerificationProgress status={traveler.verificationStatus} />
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                      <p className="text-[10px] text-slate-400">Level</p>
                      <p className="text-xs font-semibold text-slate-700 mt-0.5">{traveler.verificationLevel}</p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                      <p className="text-[10px] text-slate-400">Trust Status</p>
                      <p className="text-xs font-semibold text-slate-700 mt-0.5">{traveler.trustStatus}</p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg p-2.5 col-span-2">
                      <p className="text-[10px] text-slate-400">Verification Date</p>
                      <p className="text-xs font-semibold text-slate-700 mt-0.5">{traveler.verificationDate}</p>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-400 text-center pt-1">
                    Demo Environment · Prototype verification data only
                  </p>
                </div>
              </div>

              {/* Travel Profile */}
              <div>
                <SectionLabel>Travel Profile</SectionLabel>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Total Trips',      value: traveler.totalTrips.toString() },
                    { label: 'Completed',        value: traveler.completedTrips.toString() },
                    { label: 'Upcoming',         value: traveler.upcomingTrips.toString() },
                    { label: 'Active Bookings',  value: traveler.activeBooking ? '1' : '0' },
                  ].map(stat => (
                    <div key={stat.label} className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                      <p className="text-base font-bold text-slate-900">{stat.value}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{stat.label}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-2 p-3 border border-slate-200 rounded-lg bg-slate-50">
                  <div className="flex items-center gap-2 mb-1">
                    <BookOpen size={13} className="text-slate-400" />
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Preferences</span>
                  </div>
                  <div className="flex gap-4">
                    <div>
                      <p className="text-[11px] text-slate-400">Preferred Mode</p>
                      <p className="text-xs font-semibold text-slate-700">{traveler.preferredMode}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400">Frequent Route</p>
                      <p className="text-xs font-semibold text-slate-700 font-mono">{traveler.frequentRoute}</p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ── Bookings tab ───────────────────────────────── */}
          {activeTab === 'bookings' && (
            <div>
              <SectionLabel>Associated Bookings</SectionLabel>
              <TravelerBookings bookings={traveler.bookings} />
            </div>
          )}

          {/* ── History tab ────────────────────────────────── */}
          {activeTab === 'history' && (
            <div>
              <SectionLabel>Travel History</SectionLabel>
              <TravelerTravelHistory history={traveler.history} />
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
