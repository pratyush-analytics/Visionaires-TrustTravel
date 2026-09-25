import { lazy, Suspense, useState, useCallback, useEffect } from 'react'
import AppShell from '@/layouts/AppShell'
import DashboardPage from '@/pages/DashboardPage'
import TravelersPage from '@/pages/TravelersPage'
import FlightsPage from '@/pages/FlightsPage'
import HotelsPage from '@/pages/HotelsPage'
import BookingsPage from '@/pages/BookingsPage'
import BaggagePage from '@/pages/BaggagePage'
import BlockchainExplorerPage from '@/pages/BlockchainExplorerPage'
import DigitalIdentityPage from '@/pages/DigitalIdentityPage'
import SettingsPage from '@/pages/SettingsPage'
import NotificationsPage from '@/pages/NotificationsPage'
import { api } from '@/lib/api'
import type { NavItemId } from '@/types'
import type { Booking } from '@/lib/booking-data'

const InsurancePage = lazy(() => import('@/pages/InsurancePage'))

// ─── App root ────────────────────────────────────────────────────

export default function App() {
  const [activeNav, setActiveNav] = useState<NavItemId>('dashboard')
  const [unreadNotificationCount, setUnreadNotificationCount] = useState<number | null>(null)
  const [explorerTransactionIds, setExplorerTransactionIds] = useState<string[] | null>(null)

  // Session-level bookings — shared across Flights, Hotels → Bookings
  const [sessionBookings, setSessionBookings] = useState<Booking[]>([])

  const addBooking = useCallback((b: Booking) => {
    setSessionBookings(prev => [b, ...prev])
  }, [])

  const refreshUnreadNotificationCount = useCallback(async () => {
    try {
      const response = await api.notifications.unreadCount()
      const count = response.data?.unreadCount
      if (typeof count !== 'number') throw new Error('Unread count was missing from the API response')
      setUnreadNotificationCount(count)
    } catch {
      setUnreadNotificationCount(null)
    }
  }, [])

  useEffect(() => {
    void refreshUnreadNotificationCount()
    const refreshOnFocus = () => void refreshUnreadNotificationCount()
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refreshOnFocus()
    }
    window.addEventListener('trusttravel:notifications-changed', refreshOnFocus)
    window.addEventListener('focus', refreshOnFocus)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      window.removeEventListener('trusttravel:notifications-changed', refreshOnFocus)
      window.removeEventListener('focus', refreshOnFocus)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [refreshUnreadNotificationCount])

  function renderPage() {
    if (activeNav === 'dashboard') {
      return <DashboardPage onNavChange={setActiveNav} onUnreadCountChange={setUnreadNotificationCount} />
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
      )
    }

    if (activeNav === 'baggage') {
      return <BaggagePage />
    }

    if (activeNav === 'blockchain') {
      return <BlockchainExplorerPage
        onNavigate={setActiveNav}
        travelerTransactionIds={explorerTransactionIds}
        onClearTravelerFilter={() => setExplorerTransactionIds(null)}
      />
    }

    if (activeNav === 'identity') {
      return <DigitalIdentityPage onViewTrustRecords={(transactionIds) => {
        setExplorerTransactionIds(transactionIds)
        setActiveNav('blockchain')
      }} />
    }

    if (activeNav === 'insurance') {
      return <Suspense fallback={<div role="status" className="p-8 text-sm text-slate-500">Loading Insurance &amp; Smart Refund…</div>}><InsurancePage /></Suspense>
    }

    if (activeNav === 'notifications') {
      return <NotificationsPage onNavigate={setActiveNav} onUnreadCountChange={setUnreadNotificationCount} />
    }

    return <SettingsPage />
  }

  return (
    <AppShell activeNav={activeNav} onNavChange={setActiveNav} unreadCount={unreadNotificationCount}>
      {renderPage()}
    </AppShell>
  )
}
