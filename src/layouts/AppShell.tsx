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
  baggage:       { title: 'Baggage Tracking',    description: 'Real-time baggage status across transit checkpoints' },
  identity:      { title: 'Digital Identity',    description: 'Privacy-preserving traveler credential management' },
  insurance:     { title: 'Insurance',           description: 'Travel insurance policies and automated claims' },
  blockchain:    { title: 'Blockchain Explorer', description: 'Permissioned ledger records and smart contract events' },
  notifications: { title: 'Notifications',       description: 'System alerts and travel event notifications' },
  settings:      { title: 'Settings',            description: 'Platform configuration and preferences' },
}

interface AppShellProps {
  children: ReactNode
  activeNav: NavItemId
  onNavChange: (id: NavItemId) => void
}

export default function AppShell({ children, activeNav, onNavChange }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const meta = PAGE_META[activeNav]

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        activeNav={activeNav}
        onNavChange={onNavChange}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      {/* Main content area */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Topbar
          onMenuOpen={() => setMobileOpen(true)}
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
