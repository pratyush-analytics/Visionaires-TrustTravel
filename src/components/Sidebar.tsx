import type { ReactNode } from 'react'
import {
  LayoutDashboard,
  Users,
  Plane,
  Hotel,
  CalendarCheck,
  BriefcaseMedical,
  Fingerprint,
  ShieldCheck,
  Network,
  Bell,
  Settings,
  Shield,
  X,
  ChevronRight,
} from 'lucide-react'
import type { NavItemId } from '@/types'

// ─── Nav structure ────────────────────────────────────────────────

interface NavEntry {
  id: NavItemId
  label: string
  icon: ReactNode
}

interface NavSection {
  sectionLabel: string
  items: NavEntry[]
}

const NAV_SECTIONS: NavSection[] = [
  {
    sectionLabel: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    ],
  },
  {
    sectionLabel: 'Travel',
    items: [
      { id: 'travelers', label: 'Travelers',       icon: <Users size={16} /> },
      { id: 'flights',   label: 'Flights',         icon: <Plane size={16} /> },
      { id: 'hotels',    label: 'Hotels',           icon: <Hotel size={16} /> },
      { id: 'bookings',  label: 'Bookings',         icon: <CalendarCheck size={16} /> },
      { id: 'baggage',   label: 'Baggage Tracking', icon: <BriefcaseMedical size={16} /> },
    ],
  },
  {
    sectionLabel: 'Trust & Security',
    items: [
      { id: 'identity',   label: 'Digital Identity',   icon: <Fingerprint size={16} /> },
      { id: 'insurance',  label: 'Insurance',           icon: <ShieldCheck size={16} /> },
      { id: 'blockchain', label: 'Blockchain Explorer', icon: <Network size={16} /> },
    ],
  },
  {
    sectionLabel: 'System',
    items: [
      { id: 'notifications', label: 'Notifications', icon: <Bell size={16} /> },
      { id: 'settings',      label: 'Settings',      icon: <Settings size={16} /> },
    ],
  },
]

// ─── Props ────────────────────────────────────────────────────────

interface SidebarProps {
  activeNav: NavItemId
  onNavChange: (id: NavItemId) => void
  mobileOpen: boolean
  onMobileClose: () => void
  unreadCount: number | null
}

// ─── Component ───────────────────────────────────────────────────

export default function Sidebar({
  activeNav,
  onNavChange,
  mobileOpen,
  onMobileClose,
  unreadCount,
}: SidebarProps) {
  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={[
          'fixed inset-y-0 left-0 z-30 flex flex-col w-60 bg-white border-r border-slate-200',
          'transform transition-transform duration-200 ease-in-out',
          'lg:static lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
        aria-label="Main navigation"
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-brand-600 flex-shrink-0">
              <Shield size={16} className="text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 leading-tight">TrustTravel</p>
              <p className="text-[10px] text-slate-400 leading-tight mt-0.5 truncate">
                Travel trust operations prototype
              </p>
            </div>
          </div>
          <button
            className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex-shrink-0"
            onClick={onMobileClose}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        {/* Navigation sections */}
        <nav className="flex-1 overflow-y-auto px-2 pb-4">
          {NAV_SECTIONS.map((section) => (
            <div key={section.sectionLabel}>
              <p className="nav-section-label">{section.sectionLabel}</p>
              <ul className="space-y-0.5">
                {section.items.map((item) => {
                  const isActive = item.id === activeNav
                  return (
                    <li key={item.id}>
                      <button
                        onClick={() => {
                          onNavChange(item.id)
                          onMobileClose()
                        }}
                        className={`nav-item ${isActive ? 'nav-item-active' : ''}`}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        <span
                          className={`flex-shrink-0 ${isActive ? 'text-brand-600' : 'text-slate-400'}`}
                        >
                          {item.icon}
                        </span>
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.id === 'notifications' && unreadCount !== null && unreadCount > 0 && (
                          <span className="min-w-5 rounded-full bg-rose-100 px-1.5 py-0.5 text-center text-[10px] font-bold leading-4 text-rose-700" aria-label={`${unreadCount} unread notifications`}>
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                        {item.id === 'notifications' && unreadCount === null && (
                          <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold leading-4 text-amber-700" title="Unread count unavailable" aria-label="Unread notification count unavailable">!</span>
                        )}
                        {isActive && (
                          <ChevronRight size={12} className="text-brand-400 flex-shrink-0" />
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-100 space-y-1">
          <p className="text-[11px] text-slate-500 font-medium">TrustTravel</p>
          <p className="text-[10px] text-slate-400">Travel trust prototype</p>
        </div>
      </aside>
    </>
  )
}
