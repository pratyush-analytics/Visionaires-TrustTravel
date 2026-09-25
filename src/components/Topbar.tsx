import { useState } from 'react'
import { Menu, Bell, Search, Shield, ChevronDown, X } from 'lucide-react'

interface TopbarProps {
  onMenuOpen: () => void
  onNotificationsClick: () => void
  unreadNotificationCount: number | null
  pageTitle: string
  pageDescription?: string
}

export default function Topbar({ onMenuOpen, onNotificationsClick, unreadNotificationCount, pageTitle, pageDescription }: TopbarProps) {
  const [searchOpen, setSearchOpen] = useState(false)

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between h-14 px-4 sm:px-5 bg-white border-b border-slate-200 gap-4">

      {/* Left: menu + title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-700 hover:bg-slate-100 flex-shrink-0"
          onClick={onMenuOpen}
          aria-label="Open navigation"
        >
          <Menu size={18} />
        </button>
        <div className="min-w-0">
          <h1 className="text-sm font-semibold text-slate-800 truncate leading-tight">{pageTitle}</h1>
          {pageDescription && (
            <p className="text-[11px] text-slate-400 truncate leading-tight hidden sm:block">
              {pageDescription}
            </p>
          )}
        </div>
      </div>

      {/* Right: search + notifications + status + profile */}
      <div className="flex items-center gap-1.5 flex-shrink-0">

        {/* Search */}
        {searchOpen ? (
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
            <Search size={14} className="text-slate-400 flex-shrink-0" />
            <input
              type="text"
              placeholder="Search..."
              autoFocus
              className="text-xs text-slate-700 bg-transparent outline-none w-32 sm:w-48 placeholder:text-slate-400"
              onBlur={() => setSearchOpen(false)}
            />
            <button
              onClick={() => setSearchOpen(false)}
              className="text-slate-400 hover:text-slate-600"
              aria-label="Close search"
            >
              <X size={12} />
            </button>
          </div>
        ) : (
          <button
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-700 hover:bg-slate-100"
            onClick={() => setSearchOpen(true)}
            aria-label="Open search"
          >
            <Search size={16} />
          </button>
        )}

        {/* Notifications */}
        <button
          className="relative rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          aria-label={unreadNotificationCount === null ? 'Notifications, unread count unavailable' : `Notifications, ${unreadNotificationCount} unread`}
          onClick={onNotificationsClick}
        >
          <Bell size={16} />
          {unreadNotificationCount !== null && unreadNotificationCount > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-rose-600 px-1 text-center text-[9px] font-bold leading-4 text-white">{unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}</span>}
          {unreadNotificationCount === null && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-amber-500" />}
        </button>

        {/* Environment label — health is shown from verified API checks on Dashboard */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 border border-slate-200 rounded-lg">
          <div className="flex flex-col items-end leading-tight">
            <span className="text-[10px] font-semibold text-slate-700 whitespace-nowrap">
              TrustTravel Network
            </span>
            <span className="text-[9px] text-slate-400 whitespace-nowrap">Demo Environment</span>
          </div>
          <span className="border-l border-slate-200 pl-2 text-[10px] font-medium text-slate-500">Prototype</span>
        </div>

        {/* Profile/user */}
        <button className="flex items-center gap-1.5 pl-2 border-l border-slate-200 ml-0.5">
          <div className="flex items-center justify-center w-7 h-7 rounded-full bg-brand-100">
            <Shield size={13} className="text-brand-600" />
          </div>
          <span className="hidden sm:block text-xs font-medium text-slate-700">Admin</span>
          <ChevronDown size={12} className="hidden sm:block text-slate-400" />
        </button>

      </div>
    </header>
  )
}
