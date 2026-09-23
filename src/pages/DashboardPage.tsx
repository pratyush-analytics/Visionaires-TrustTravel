import type { NavItemId } from '@/types'
import KpiCards from '@/components/dashboard/KpiCards'
import TrustNetworkStatus from '@/components/dashboard/TrustNetworkStatus'
import TravelJourneyFlow from '@/components/dashboard/TravelJourneyFlow'
import RecentTravelEvents from '@/components/dashboard/RecentTravelEvents'
import ActiveBookings from '@/components/dashboard/ActiveBookings'
import BaggageMonitor from '@/components/dashboard/BaggageMonitor'
import InsuranceActivity from '@/components/dashboard/InsuranceActivity'
import BlockchainActivity from '@/components/dashboard/BlockchainActivity'
import QuickActions from '@/components/dashboard/QuickActions'

interface DashboardPageProps {
  onNavChange: (id: NavItemId) => void
}

export default function DashboardPage({ onNavChange }: DashboardPageProps) {
  return (
    <div className="px-4 sm:px-5 lg:px-7 py-6 max-w-screen-2xl mx-auto space-y-5">

      {/* ─── Page header ───────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 leading-tight">
            Good morning, Visionaires
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Monitor trusted travel activity across the TrustTravel ecosystem.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="badge bg-brand-50 text-brand-700 border border-brand-200 text-[11px]">
            SIH 2026
          </span>
          <span className="badge bg-amber-50 text-amber-700 border border-amber-200 text-[11px]">
            Demo Environment
          </span>
        </div>
      </div>

      {/* ─── KPI Cards ─────────────────────────────────────────── */}
      <KpiCards />

      {/* ─── Journey + Network (side by side on large screens) ─── */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
        <div className="xl:col-span-3">
          <TravelJourneyFlow />
        </div>
        <div className="xl:col-span-1">
          <TrustNetworkStatus />
        </div>
      </div>

      {/* ─── Quick Actions ──────────────────────────────────────── */}
      <QuickActions onNavChange={onNavChange} />

      {/* ─── Events + Bookings ─────────────────────────────────── */}
      <RecentTravelEvents />
      <ActiveBookings />

      {/* ─── Bottom 3-column panels ────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        <BaggageMonitor />
        <InsuranceActivity />
        <BlockchainActivity />
      </div>

      {/* ─── Footer strip ──────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-200 text-[11px] text-slate-400">
        <span>TrustTravel · Smart India Hackathon 2026 · Problem Statement 26204</span>
        <span>Team Visionaires · Phase 2: UI/UX · All data is synthetic demo</span>
      </div>

    </div>
  )
}
