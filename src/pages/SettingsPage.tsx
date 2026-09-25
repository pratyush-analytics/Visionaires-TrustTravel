import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, CircleAlert, RefreshCw, Server, ShieldCheck } from 'lucide-react'
import { api, type TrustStatusApiRecord } from '@/lib/api'

type ServiceStatus = Awaited<ReturnType<typeof api.health>>

export default function SettingsPage() {
  const [service, setService] = useState<ServiceStatus | null>(null)
  const [trust, setTrust] = useState<TrustStatusApiRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [healthResult, trustResult] = await Promise.allSettled([api.health(), api.trustStatus()])
      if (healthResult.status === 'fulfilled') setService(healthResult.value)
      else setService(null)
      if (trustResult.status === 'fulfilled') setTrust(trustResult.value)
      else setTrust(null)
      if (healthResult.status === 'rejected' && trustResult.status === 'rejected') {
        throw new Error('The TrustTravel API and ledger status are unavailable. Check that the backend is running.')
      }
      if (healthResult.status === 'rejected' || trustResult.status === 'rejected') {
        setError('Some system status could not be loaded. Refresh to try again.')
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'System status could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  const StatusIcon = error ? CircleAlert : CheckCircle2
  const statusClass = error ? 'text-amber-700 bg-amber-50' : 'text-emerald-700 bg-emerald-50'

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-5 lg:px-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Settings</h1>
          <p className="mt-1 text-sm text-slate-500">Service status and TrustTravel prototype information.</p>
        </div>
        <button className="btn-secondary inline-flex items-center justify-center gap-2" onClick={() => void refresh()} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          Refresh status
        </button>
      </div>

      {error && <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</div>}

      <section className="grid gap-4 md:grid-cols-2" aria-label="System status">
        <article className="card space-y-4">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-sky-50 p-2 text-sky-700"><Server size={18} /></span>
            <div><h2 className="font-semibold text-slate-900">API and database</h2><p className="text-xs text-slate-500">Live service health check</p></div>
          </div>
          {service ? <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Service</dt><dd className="font-medium text-slate-800">{service.service}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-500">API status</dt><dd className="font-medium text-slate-800">{service.status}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Database</dt><dd className="font-medium text-slate-800">{service.database}</dd></div>
          </dl> : <p className="text-sm text-slate-500">{loading ? 'Checking service…' : 'Status unavailable'}</p>}
        </article>

        <article className="card space-y-4">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-violet-50 p-2 text-violet-700"><ShieldCheck size={18} /></span>
            <div><h2 className="font-semibold text-slate-900">Trust ledger</h2><p className="text-xs text-slate-500">Database-backed hash-linked prototype ledger</p></div>
          </div>
          {trust ? <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Ledger status</dt><dd className="font-medium text-slate-800">{trust.status}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Blocks</dt><dd className="font-medium text-slate-800">{trust.blocks}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Transactions</dt><dd className="font-medium text-slate-800">{trust.transactions}</dd></div>
          </dl> : <p className="text-sm text-slate-500">{loading ? 'Checking ledger…' : 'Status unavailable'}</p>}
        </article>
      </section>

      <section className="card space-y-3">
        <div className="flex items-center gap-2"><StatusIcon size={17} className={error ? 'text-amber-600' : 'text-emerald-600'} /><h2 className="font-semibold text-slate-900">Product and data</h2></div>
        <p className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass}`}>{error ? 'Review service status' : loading ? 'Checking' : 'Status reviewed'}</p>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-slate-600">
          <li>TrustTravel stores traveler, booking, baggage, travel-event, claim, refund, notification, and ledger records in the configured SQLite database.</li>
          <li>Flight and hotel catalog details, disruption events, compensation rules, and refunds are prototype data and simulations.</li>
          <li>The ledger is not a decentralized production blockchain. Airline, hotel, insurer, payment, and identity-provider integrations are not configured here.</li>
          <li>Authentication and authorization are not implemented; use only in a trusted demonstration environment.</li>
        </ul>
      </section>
    </div>
  )
}
