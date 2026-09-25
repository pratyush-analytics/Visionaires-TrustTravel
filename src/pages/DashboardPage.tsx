import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity, Bell, BriefcaseMedical, CalendarCheck, CheckCircle2, CircleAlert,
  Fingerprint, Network, RefreshCw, ShieldCheck, Users,
} from 'lucide-react'
import type { NavItemId } from '@/types'
import { api, type NotificationApiRecord } from '@/lib/api'
import KpiCards, { type DashboardMetric } from '@/components/dashboard/KpiCards'

interface DashboardSnapshot {
  travelers: Awaited<ReturnType<typeof api.travelers.getAll>>['data']
  bookings: Awaited<ReturnType<typeof api.bookings.getAll>>['data']
  baggage: Awaited<ReturnType<typeof api.baggage.getAll>>['data']
  trust: Awaited<ReturnType<typeof api.trustStatus>>
  claims: Awaited<ReturnType<typeof api.insurance.claims>>['data']
  notifications: NotificationApiRecord[]
  health: Awaited<ReturnType<typeof api.health>>
}

interface DashboardPageProps {
  onNavChange: (id: NavItemId) => void
  onUnreadCountChange: (count: number | null) => void
}

function notificationDestination(notification: NotificationApiRecord): NavItemId {
  if (notification.type.startsWith('BAGGAGE_')) return 'baggage'
  if (notification.type.startsWith('INSURANCE_') || notification.type.startsWith('REFUND_')) return 'insurance'
  if (notification.type.startsWith('FLIGHT_')) return 'bookings'
  return 'bookings'
}

function dateLabel(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Unknown time' : date.toLocaleString()
}

export default function DashboardPage({ onNavChange, onUnreadCountChange }: DashboardPageProps) {
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null)
  const [unreadCount, setUnreadCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    setSnapshot(null)
    setUnreadCount(null)
    try {
      const [travelers, bookings, baggage, trust, claims, notifications, unread, health] = await Promise.all([
        api.travelers.getAll(),
        api.bookings.getAll(),
        api.baggage.getAll(),
        api.trustStatus(),
        api.insurance.claims(),
        api.notifications.getAll(),
        api.notifications.unreadCount(),
        api.health(),
      ])
      const count = unread.data?.unreadCount
      if (!travelers.data || !bookings.data || !baggage.data || !claims.data || !notifications.data || typeof count !== 'number') {
        throw new Error('One or more dashboard API responses were incomplete.')
      }
      setSnapshot({
        travelers: travelers.data,
        bookings: bookings.data,
        baggage: baggage.data,
        trust,
        claims: claims.data,
        notifications: notifications.data,
        health,
      })
      setUnreadCount(count)
      onUnreadCountChange(count)
    } catch (cause) {
      onUnreadCountChange(null)
      setError(cause instanceof Error ? cause.message : 'Dashboard data could not be refreshed.')
    } finally {
      setLoading(false)
    }
  }, [onUnreadCountChange])

  useEffect(() => { void refresh() }, [refresh])

  const metrics = useMemo<DashboardMetric[]>(() => {
    if (!snapshot) return []
    const travelers = snapshot.travelers ?? []
    const bookings = snapshot.bookings ?? []
    const baggage = snapshot.baggage ?? []
    const claims = snapshot.claims ?? []
    const activeBookings = bookings.filter((item) => item.status === 'PENDING' || item.status === 'CONFIRMED').length
    const inTransitBaggage = baggage.filter((item) => item.status === 'IN_TRANSIT').length
    const delayedBaggage = baggage.filter((item) => item.status === 'DELAYED').length
    const completedRefunds = claims.filter((claim) => claim.status === 'COMPLETED').length
    return [
      { id: 'travelers', label: 'Total Travelers', value: travelers.length, description: 'Persisted traveler records', icon: <Users size={17} />, color: 'bg-violet-50 text-violet-700' },
      { id: 'verified', label: 'Verified Travelers', value: travelers.filter((item) => item.verificationStatus === 'VERIFIED').length, description: 'Traveler API verification status', icon: <Fingerprint size={17} />, color: 'bg-emerald-50 text-emerald-700' },
      { id: 'bookings', label: 'Active / Upcoming Bookings', value: activeBookings, description: 'Pending and confirmed bookings', icon: <CalendarCheck size={17} />, color: 'bg-sky-50 text-sky-700' },
      { id: 'transactions', label: 'Blockchain Transactions', value: snapshot.trust.transactions, description: 'Trust status API ledger count', icon: <Network size={17} />, color: 'bg-indigo-50 text-indigo-700' },
      { id: 'blocks', label: 'Blockchain Blocks', value: snapshot.trust.blocks, description: 'Trust status API block count', icon: <Activity size={17} />, color: 'bg-cyan-50 text-cyan-700' },
      { id: 'in-transit', label: 'Baggage in Transit', value: inTransitBaggage, description: 'Persisted IN_TRANSIT status', icon: <BriefcaseMedical size={17} />, color: 'bg-amber-50 text-amber-700' },
      { id: 'delayed', label: 'Delayed Baggage', value: delayedBaggage, description: 'Persisted DELAYED status', icon: <CircleAlert size={17} />, color: 'bg-orange-50 text-orange-700' },
      { id: 'claims', label: 'Prototype Claims', value: claims.length, description: 'Persisted insurance claims', icon: <ShieldCheck size={17} />, color: 'bg-rose-50 text-rose-700' },
      { id: 'refunds', label: 'Prototype Refunds', value: completedRefunds, description: 'Completed prototype claim records', icon: <CheckCircle2 size={17} />, color: 'bg-brand-50 text-brand-700' },
    ]
  }, [snapshot])

  return (
    <div className="mx-auto max-w-screen-2xl space-y-5 px-4 py-6 sm:px-5 lg:px-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">TrustTravel overview</p>
          <h1 className="mt-1 text-xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Live system data · Updated from TrustTravel APIs</p>
        </div>
        <button type="button" onClick={() => void refresh()} disabled={loading} className="btn-secondary inline-flex items-center gap-2 self-start">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh dashboard
        </button>
      </div>

      {loading && <div role="status" className="card text-sm text-slate-500">Loading live system data…</div>}
      {!loading && error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><p className="font-semibold">Dashboard data is unavailable.</p><p className="mt-1">{error}</p><button type="button" onClick={() => void refresh()} className="mt-3 font-semibold underline">Try again</button></div>}
      {!loading && !error && snapshot && <>
        <KpiCards metrics={metrics} />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.6fr)]">
          <section className="card !p-0">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div><h2 className="text-sm font-semibold text-slate-900">Recent Activity</h2><p className="mt-0.5 text-xs text-slate-500">Latest persisted TrustTravel notifications</p></div>
              <button type="button" onClick={() => onNavChange('notifications')} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800"><Bell size={13} /> {unreadCount ?? 0} unread</button>
            </div>
            {snapshot.notifications.length === 0 ? <div className="p-8 text-center text-sm text-slate-500">No recent TrustTravel activity.</div> : <ul className="divide-y divide-slate-100">
              {snapshot.notifications.slice(0, 8).map((item) => <li key={item.notificationId}>
                <button type="button" onClick={() => onNavChange(notificationDestination(item))} className="flex w-full items-start gap-3 px-5 py-3.5 text-left hover:bg-slate-50">
                  <span className={`mt-0.5 h-2 w-2 flex-shrink-0 rounded-full ${item.severity === 'WARNING' ? 'bg-amber-500' : item.severity === 'SUCCESS' ? 'bg-emerald-500' : 'bg-sky-500'}`} />
                  <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-slate-800">{item.title}</span><span className="mt-1 block truncate text-xs text-slate-500">{item.message}</span><span className="mt-1.5 block text-[10px] text-slate-400">{item.booking ? `${item.booking.bookingId} · ${item.booking.traveler.name} · ` : ''}{dateLabel(item.createdAt)}</span></span>
                  {!item.read && <span className="mt-1 rounded-full bg-brand-50 px-2 py-0.5 text-[9px] font-semibold text-brand-700">NEW</span>}
                </button>
              </li>)}
            </ul>}
          </section>

          <section className="card">
            <h2 className="text-sm font-semibold text-slate-900">System Status</h2>
            <p className="mt-0.5 text-xs text-slate-500">Based on successful health and trust API checks</p>
            <div className="mt-4 space-y-3">
              <StatusLine label="Database / API" value={snapshot.health.database === 'connected' && snapshot.health.status === 'online' ? 'Operational' : 'Unavailable'} detail={`${snapshot.health.service} · ${snapshot.health.database}`} />
              <StatusLine label="TrustTravel Ledger" value={snapshot.trust.status === 'operational' ? 'Operational' : 'Unavailable'} detail={`${snapshot.trust.blocks} blocks · ${snapshot.trust.transactions} transactions`} />
            </div>
            <div className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
              Trust scores remain the values stored on traveler records. No new trust-score calculation is applied here.
            </div>
          </section>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-[11px] text-slate-400">
          <span>Manual refresh · No streaming transport is enabled</span>
          <button type="button" onClick={() => onNavChange('identity')} className="inline-flex items-center gap-1.5 hover:text-brand-700"><Fingerprint size={13} /> Digital Identity</button>
        </div>
      </>}
    </div>
  )
}

function StatusLine({ label, value, detail }: { label: string; value: string; detail: string }) {
  const available = value === 'Operational'
  return <div className="flex items-center gap-3 rounded-lg border border-slate-100 p-3">
    <span className={`h-2.5 w-2.5 rounded-full ${available ? 'bg-emerald-500' : 'bg-rose-500'}`} />
    <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-slate-800">{label}</p><p className="mt-0.5 truncate text-[11px] text-slate-400">{detail}</p></div>
    <span className={`text-[11px] font-semibold ${available ? 'text-emerald-700' : 'text-rose-700'}`}>{value}</span>
  </div>
}
