import {
  UserPlus,
  CalendarPlus,
  BriefcaseMedical,
  Fingerprint,
  Network,
  Zap,
} from 'lucide-react'
import type { NavItemId } from '@/types'
import SectionHeader from '@/components/ui/SectionHeader'

interface QuickAction {
  id: string
  label: string
  icon: React.ReactNode
  targetNav?: NavItemId
  comingSoon?: boolean
}

const QUICK_ACTIONS: QuickAction[] = [
  { id: 'add-traveler',     label: 'Add Traveler',        icon: <UserPlus size={18} />,       targetNav: 'travelers' },
  { id: 'create-booking',   label: 'Create Booking',      icon: <CalendarPlus size={18} />,   targetNav: 'bookings' },
  { id: 'track-baggage',    label: 'Track Baggage',       icon: <BriefcaseMedical size={18}/>, targetNav: 'baggage' },
  { id: 'verify-identity',  label: 'Verify Identity',     icon: <Fingerprint size={18} />,    targetNav: 'identity' },
  { id: 'view-blockchain',  label: 'View Blockchain',     icon: <Network size={18} />,        targetNav: 'blockchain' },
  { id: 'simulate-event',   label: 'Simulate Travel Event', icon: <Zap size={18} />,         comingSoon: true },
]

interface QuickActionsProps {
  onNavChange: (id: NavItemId) => void
}

export default function QuickActions({ onNavChange }: QuickActionsProps) {
  return (
    <div className="card">
      <SectionHeader title="Quick Actions" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action.id}
            onClick={() => {
              if (action.targetNav) {
                onNavChange(action.targetNav)
              }
            }}
            title={action.comingSoon ? 'Coming in next phase' : undefined}
            className={[
              'flex flex-col items-center gap-2 px-3 py-4 rounded-xl border',
              'text-xs font-medium text-center transition-all duration-150',
              action.comingSoon
                ? 'border-dashed border-slate-200 text-slate-400 bg-slate-50 cursor-not-allowed'
                : 'border-slate-200 text-slate-600 bg-white hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50 hover:shadow-sm',
            ].join(' ')}
          >
            <span className={action.comingSoon ? 'text-slate-300' : 'text-slate-500'}>
              {action.icon}
            </span>
            <span className="leading-tight">{action.label}</span>
            {action.comingSoon && (
              <span className="text-[9px] text-slate-400 font-normal">Next phase</span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}
