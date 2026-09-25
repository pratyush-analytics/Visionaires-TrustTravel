import type { ReactNode } from 'react'
import { useState } from 'react'
import Sidebar from '@/components/Sidebar'
import Topbar from '@/components/Topbar'
import type { NavItemId, PageMeta } from '@/types'

const PAGE_META: Record<NavItemId, PageMeta> = {
  dashboard:     { title: 'Dashboard',          description: 'TrustTravel ecosystem overview' },
  travelers:     { title: 'Travelers',           description: 'Registered traveler profiles and identities' },
  flights:       { title: 'Flights',             description: 'Flight search, selection, and booking management' },
  hotels:        { title: 'Hotels',              description: 'Hotel inventory and booking confirmation' },
  bookings:      { title: 'Bookings',            description: 'Booking lifecycle management and status tracking' },
  baggage:       { title: 'Baggage Tracking',    description: 'Prototype baggage checkpoints linked to persisted flight bookings' },
  identity:      { title: 'Digital Identity',    description: 'Traveler identity and trust profile from persisted TrustTravel records' },
  insurance:     { title: 'Insurance & Smart Refund', description: 'Prototype event-based compensation and refund simulation' },
  blockchain:    { title: 'Blockchain Explorer', description: 'Read-only blocks and transaction records from the TrustTravel prototype ledger' },
  notifications: { title: 'Notifications',       description: 'System alerts and travel event notifications' },
  settings:      { title: 'Settings',            description: 'Service status and prototype information' },
}

interface AppShellProps {
  children: ReactNode
  activeNav: NavItemId
  onNavChange: (id: NavItemId) => void
  unreadCount: number | null
}

export default function AppShell({ children, activeNav, onNavChange, unreadCount }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const meta = PAGE_META[activeNav]

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        activeNav={activeNav}
        onNavChange={onNavChange}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        unreadCount={unreadCount}
      />

      {/* Main content area */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Topbar
          onMenuOpen={() => setMobileOpen(true)}
          onNotificationsClick={() => onNavChange('notifications')}
          unreadNotificationCount={unreadCount}
          pageTitle={meta.title}
          pageDescription={meta.description}
        />
        <main className="flex-1 overflow-y-auto bg-slate-50">
          {children}
        </main>
      </div>
    </div>
  )
}
