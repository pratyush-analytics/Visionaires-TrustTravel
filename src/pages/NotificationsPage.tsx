import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Bell, BriefcaseMedical, CalendarCheck, Check, CheckCheck, ChevronRight,
  CircleAlert, Clock3, Fingerprint, Plane, RefreshCw, ShieldCheck,
} from 'lucide-react'
import type { NavItemId } from '@/types'
import { api, type NotificationApiRecord } from '@/lib/api'

type Filter = 'ALL' | 'UNREAD' | 'BOOKING' | 'BAGGAGE' | 'DISRUPTION' | 'INSURANCE'

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'UNREAD', label: 'Unread' },
  { id: 'BOOKING', label: 'Booking' },
  { id: 'BAGGAGE', label: 'Baggage' },
  { id: 'DISRUPTION', label: 'Travel disruption' },
  { id: 'INSURANCE', label: 'Insurance' },
]

function category(type: string): Exclude<Filter, 'ALL' | 'UNREAD'> {
  if (type.startsWith('BAGGAGE_')) return 'BAGGAGE'
  if (type.startsWith('FLIGHT_')) return 'DISRUPTION'
  if (type.startsWith('INSURANCE_') || type.startsWith('REFUND_')) return 'INSURANCE'
  return 'BOOKING'
}

function categoryIcon(type: string) {
  const group = category(type)
  if (group === 'BAGGAGE') return <BriefcaseMedical size={17} />
  if (group === 'DISRUPTION') return <Plane size={17} />
  if (group === 'INSURANCE') return <ShieldCheck size={17} />
  return <CalendarCheck size={17} />
}

function categoryStyle(type: string) {
  const group = category(type)
  if (group === 'BAGGAGE') return 'bg-amber-50 text-amber-700'
  if (group === 'DISRUPTION') return 'bg-orange-50 text-orange-700'
  if (group === 'INSURANCE') return 'bg-rose-50 text-rose-700'
  return 'bg-sky-50 text-sky-700'
}

function metadataText(notification: NotificationApiRecord, key: string): string | null {
  const value = notification.metadata[key]
  return typeof value === 'string' || typeof value === 'number' ? String(value) : null
}

function displayDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Unknown time' : date.toLocaleString()
}

interface NotificationsPageProps {
  onNavigate: (id: NavItemId) => void
  onUnreadCountChange: (count: number | null) => void
}

export default function NotificationsPage({ onNavigate, onUnreadCountChange }: NotificationsPageProps) {
  const [notifications, setNotifications] = useState<NotificationApiRecord[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('ALL')
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [records, unread] = await Promise.all([api.notifications.getAll(), api.notifications.unreadCount()])
      const nextUnread = unread.data?.unreadCount
      if (!records.data || typeof nextUnread !== 'number') throw new Error('The notifications response was incomplete.')
      setNotifications(records.data)
      setUnreadCount(nextUnread)
      onUnreadCountChange(nextUnread)
      setSelectedId((current) => current && records.data?.some((item) => item.notificationId === current) ? current : records.data?.[0]?.notificationId ?? null)
    } catch (cause) {
      setNotifications([])
      setUnreadCount(0)
      onUnreadCountChange(null)
      setError(cause instanceof Error ? cause.message : 'Notifications could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [onUnreadCountChange])

  useEffect(() => { void refresh() }, [refresh])

  const visibleNotifications = useMemo(() => notifications.filter((item) => {
    if (filter === 'UNREAD') return !item.read
    return filter === 'ALL' || category(item.type) === filter
  }), [filter, notifications])
  const selected = notifications.find((item) => item.notificationId === selectedId) ?? null

  const markRead = async (notification: NotificationApiRecord) => {
    setSelectedId(notification.notificationId)
    if (notification.read) return
    setWorking(true)
    setError(null)
    try {
      await api.notifications.markRead(notification.notificationId)
      const unread = await api.notifications.unreadCount()
      const count = unread.data?.unreadCount
      if (typeof count !== 'number') throw new Error('The unread count response was incomplete.')
      setNotifications((items) => items.map((item) => item.notificationId === notification.notificationId ? { ...item, read: true } : item))
      setUnreadCount(count)
      onUnreadCountChange(count)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'This notification could not be marked as read.')
    } finally {
      setWorking(false)
    }
  }

  const markAllRead = async () => {
    setWorking(true)
    setError(null)
    try {
      await api.notifications.markAllRead()
      const unread = await api.notifications.unreadCount()
      const count = unread.data?.unreadCount
      if (typeof count !== 'number') throw new Error('The unread count response was incomplete.')
      setNotifications((items) => items.map((item) => ({ ...item, read: true })))
      setUnreadCount(count)
      onUnreadCountChange(count)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Notifications could not be marked as read.')
    } finally {
      setWorking(false)
    }
  }

  const destination: NavItemId | null = selected
    ? category(selected.type) === 'BAGGAGE' ? 'baggage'
      : category(selected.type) === 'INSURANCE' ? 'insurance'
        : category(selected.type) === 'DISRUPTION' ? 'bookings'
          : 'bookings'
    : null
  const transactionId = selected ? metadataText(selected, 'transactionId') : null
  const travelerId = selected?.traveler?.travelerId ?? selected?.booking?.traveler.travelerId ?? null

  return (
    <div className="mx-auto max-w-screen-2xl space-y-5 px-4 py-6 sm:px-5 lg:px-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">System activity</p>
          <h1 className="mt-1 text-xl font-bold text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">Events recorded by TrustTravel services.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700">{unreadCount} unread</span>
          <button type="button" onClick={() => void refresh()} disabled={loading} className="btn-secondary inline-flex items-center gap-2">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button type="button" onClick={() => void markAllRead()} disabled={working || unreadCount === 0} className="btn-primary inline-flex items-center gap-2">
            <CheckCheck size={14} /> Mark all read
          </button>
        </div>
      </div>

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((item) => (
          <button key={item.id} type="button" onClick={() => setFilter(item.id)} className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium ${filter === item.id ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
            {item.label}{item.id === 'UNREAD' ? ` (${unreadCount})` : ''}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        <section className="card min-h-[400px] !p-0" aria-label="Notification list">
          {loading ? <div role="status" className="p-8 text-sm text-slate-500">Loading notifications…</div>
            : visibleNotifications.length === 0 ? <div className="flex min-h-[360px] flex-col items-center justify-center p-8 text-center">
              <div className="mb-3 rounded-full bg-slate-100 p-3 text-slate-500"><Bell size={21} /></div>
              <p className="text-sm font-semibold text-slate-800">No notifications yet.</p>
              <p className="mt-1 text-xs text-slate-500">Recorded booking, baggage, disruption, and insurance events will appear here.</p>
            </div> : <ul className="divide-y divide-slate-100">
              {visibleNotifications.map((item) => (
                <li key={item.notificationId}>
                  <button type="button" onClick={() => void markRead(item)} className={`flex w-full gap-3 px-4 py-4 text-left transition hover:bg-slate-50 sm:px-5 ${selectedId === item.notificationId ? 'bg-brand-50/60' : ''}`}>
                    <span className={`mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${categoryStyle(item.type)}`}>{categoryIcon(item.type)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className={`truncate text-sm ${item.read ? 'font-medium text-slate-700' : 'font-semibold text-slate-900'}`}>{item.title}</span>
                        {!item.read && <span className="h-2 w-2 flex-shrink-0 rounded-full bg-brand-600" aria-label="Unread" />}
                      </span>
                      <span className="mt-1 block line-clamp-2 text-xs leading-5 text-slate-500">{item.message}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                        <span>{displayDate(item.createdAt)}</span>
                        {item.booking && <span>{item.booking.bookingId} · {item.booking.traveler.name}</span>}
                        <span className="font-mono">{item.type}</span>
                      </span>
                    </span>
                    {item.read && <Check size={15} className="mt-1 text-slate-300" aria-label="Read" />}
                  </button>
                </li>
              ))}
            </ul>}
        </section>

        <aside className="card min-h-[300px]">
          {selected ? <>
            <div className="flex items-start justify-between gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${categoryStyle(selected.type)}`}>{categoryIcon(selected.type)}</div>
              <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase ${selected.read ? 'bg-slate-100 text-slate-500' : 'bg-brand-50 text-brand-700'}`}>{selected.read ? 'Read' : 'Unread'}</span>
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900">{selected.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{selected.message}</p>
            <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-xs">
              <Detail label="Notification ID" value={selected.notificationId} />
              <Detail label="Event type" value={selected.type} />
              <Detail label="Recorded" value={displayDate(selected.createdAt)} />
              <Detail label="Traveler" value={selected.traveler ? `${selected.traveler.name} · ${selected.traveler.travelerId}` : '—'} />
              <Detail label="Booking" value={selected.booking?.bookingId ?? '—'} />
              <Detail label="Related record" value={metadataText(selected, 'baggageTagId') ?? metadataText(selected, 'claimId') ?? selected.booking?.type ?? '—'} />
              <Detail label="Blockchain transaction" value={transactionId ?? 'No linked transaction'} />
              <Detail label="Blockchain hash" value={metadataText(selected, 'blockchainHash') ?? 'No linked hash'} />
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              {destination && <button type="button" onClick={() => onNavigate(destination)} className="btn-primary inline-flex items-center gap-2">Open related module <ChevronRight size={14} /></button>}
              {transactionId && <button type="button" onClick={() => onNavigate('blockchain')} className="btn-secondary inline-flex items-center gap-2">Blockchain Explorer</button>}
              {travelerId && <button type="button" onClick={() => onNavigate('identity')} className="btn-secondary inline-flex items-center gap-2"><Fingerprint size={14} /> Digital Identity</button>}
            </div>
          </> : <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
            <div className="mb-3 rounded-full bg-slate-100 p-3 text-slate-500"><CircleAlert size={20} /></div>
            <h2 className="text-sm font-semibold text-slate-800">Notification details</h2>
            <p className="mt-1 text-xs text-slate-500">Select a notification to inspect its related records.</p>
          </div>}
          <p className="mt-6 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-400"><Clock3 size={12} /> Read state is stored by the TrustTravel API.</p>
        </aside>
      </div>
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="grid grid-cols-[130px_minmax(0,1fr)] gap-2">
    <dt className="text-slate-400">{label}</dt>
    <dd className="break-all font-medium text-slate-700">{value}</dd>
  </div>
}
