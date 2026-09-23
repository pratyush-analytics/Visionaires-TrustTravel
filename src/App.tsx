import type { ReactNode } from 'react'
import { useState, useCallback } from 'react'
import {
  BriefcaseMedical,
  Fingerprint,
  ShieldCheck,
  Network,
  Bell,
  Settings,
} from 'lucide-react'
import AppShell from '@/layouts/AppShell'
import DashboardPage from '@/pages/DashboardPage'
import TravelersPage from '@/pages/TravelersPage'
import FlightsPage from '@/pages/FlightsPage'
import HotelsPage from '@/pages/HotelsPage'
import BookingsPage from '@/pages/BookingsPage'
import PlaceholderPage from '@/components/PlaceholderPage'
import type { NavItemId } from '@/types'
import type { Booking } from '@/lib/booking-data'

// ─── Placeholder page content map ────────────────────────────────

interface ModuleContent {
  icon: ReactNode
  title: string
  module: string
  phase: number
  description: string
  capabilities: { label: string }[]
}

type PlaceholderNavId = Exclude<NavItemId, 'dashboard' | 'travelers' | 'flights' | 'hotels' | 'bookings'>

const MODULE_CONTENT: Record<PlaceholderNavId, ModuleContent> = {
  baggage: {
    icon: <BriefcaseMedical size={22} />,
    title: 'Baggage Tracking',
    module: 'Baggage Tracking Module',
    phase: 12,
    description:
      'The Baggage Tracking module will provide end-to-end bag tracking using blockchain-anchored checkpoints at every transit point.',
    capabilities: [
      { label: 'Bag registration on check-in' },
      { label: 'Checkpoint event anchoring' },
      { label: 'Real-time bag location status' },
      { label: 'QR / tag-based bag lookup' },
      { label: 'Delay and loss detection' },
      { label: 'Automated insurance trigger on loss' },
    ],
  },
  identity: {
    icon: <Fingerprint size={22} />,
    title: 'Digital Identity',
    module: 'Digital Identity Module',
    phase: 11,
    description:
      'The Digital Identity module will issue and verify privacy-preserving traveler credentials, enabling secure and selective identity disclosure at checkpoints.',
    capabilities: [
      { label: 'Digital credential issuance' },
      { label: 'Selective disclosure verification' },
      { label: 'Passport / DigiLocker linkage (design only)' },
      { label: 'Identity proof anchoring' },
      { label: 'Cross-stakeholder verification' },
      { label: 'Revocation and expiry management' },
    ],
  },
  insurance: {
    icon: <ShieldCheck size={22} />,
    title: 'Insurance',
    module: 'Travel Insurance Module',
    phase: 13,
    description:
      'The Insurance module will automate travel insurance policy management and claim processing through parametric smart contracts.',
    capabilities: [
      { label: 'Policy creation on booking' },
      { label: 'Parametric trigger conditions' },
      { label: 'Automated claim detection' },
      { label: 'Smart contract payout processing' },
      { label: 'Claim history and audit trail' },
      { label: 'Multi-stakeholder verification' },
    ],
  },
  blockchain: {
    icon: <Network size={22} />,
    title: 'Blockchain Explorer',
    module: 'Blockchain Explorer Module',
    phase: 16,
    description:
      'The Blockchain Explorer will provide a public, read-only view of all anchored travel records, smart contract events, and identity proofs on the permissioned ledger.',
    capabilities: [
      { label: 'Block and transaction browser' },
      { label: 'Smart contract event log' },
      { label: 'Identity proof verification' },
      { label: 'Travel record lookup by ID' },
      { label: 'Stakeholder activity view' },
      { label: 'Export and audit reports' },
    ],
  },
  notifications: {
    icon: <Bell size={22} />,
    title: 'Notifications',
    module: 'Notification Module',
    phase: 15,
    description:
      'The Notification module will deliver real-time alerts for booking updates, flight changes, baggage status, and insurance events across all stakeholders.',
    capabilities: [
      { label: 'In-app notification centre' },
      { label: 'Real-time push delivery (WebSocket / SSE)' },
      { label: 'Email notification templates' },
      { label: 'Per-event subscription settings' },
      { label: 'Notification read and archive management' },
      { label: 'Stakeholder-specific alert routing' },
    ],
  },
  settings: {
    icon: <Settings size={22} />,
    title: 'Settings',
    module: 'System Configuration',
    phase: 20,
    description:
      'The Settings module will allow administrators to configure platform parameters, manage API connections, and control system-level preferences.',
    capabilities: [
      { label: 'Platform configuration panel' },
      { label: 'User and role management' },
      { label: 'API key and integration settings' },
      { label: 'Blockchain node configuration' },
      { label: 'Notification preferences' },
      { label: 'Audit log access' },
    ],
  },
}

// ─── App root ────────────────────────────────────────────────────

export default function App() {
  const [activeNav, setActiveNav] = useState<NavItemId>('dashboard')

  // Session-level bookings — shared across Flights, Hotels → Bookings
  const [sessionBookings, setSessionBookings] = useState<Booking[]>([])

  const addBooking = useCallback((b: Booking) => {
    setSessionBookings(prev => [b, ...prev])
  }, [])

  function renderPage() {
    if (activeNav === 'dashboard') {
      return <DashboardPage onNavChange={setActiveNav} />
    }

    if (activeNav === 'travelers') {
      return <TravelersPage />
    }

    if (activeNav === 'flights') {
      return (
        <FlightsPage
          onBookingCreated={addBooking}
          onGoToBookings={() => setActiveNav('bookings')}
        />
      )
    }

    if (activeNav === 'hotels') {
      return (
        <HotelsPage
          onBookingCreated={addBooking}
          onGoToBookings={() => setActiveNav('bookings')}
        />
      )
    }

    if (activeNav === 'bookings') {
return (
  <BookingsPage
    bookings={sessionBookings}
    onBookingsLoaded={setSessionBookings}
  />
)    }

    const content = MODULE_CONTENT[activeNav as PlaceholderNavId]
    return (
      <PlaceholderPage
        icon={content.icon}
        title={content.title}
        module={content.module}
        phase={content.phase}
        description={content.description}
        capabilities={content.capabilities}
      />
    )
  }

  return (
    <AppShell activeNav={activeNav} onNavChange={setActiveNav}>
      {renderPage()}
    </AppShell>
  )
}
