import type { ReactNode } from 'react'

interface CapabilityItem {
  label: string
}

interface PlaceholderPageProps {
  icon: ReactNode
  title: string
  module: string
  phase: number
  description: string
  capabilities: CapabilityItem[]
}

export default function PlaceholderPage({
  icon,
  title,
  module,
  phase,
  description,
  capabilities,
}: PlaceholderPageProps) {
  return (
    <div className="px-4 sm:px-6 lg:px-8 py-10 max-w-2xl mx-auto">
      {/* Icon + title */}
      <div className="flex items-start gap-4 mb-6">
        <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex-shrink-0">
          <span className="text-slate-500">{icon}</span>
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h2 className="text-lg font-bold text-slate-800">{title}</h2>
            <span className="badge bg-amber-50 text-amber-700 border border-amber-200">
              Phase {phase}
            </span>
          </div>
          <p className="text-xs text-brand-600 font-medium">{module}</p>
        </div>
      </div>

      {/* Status card */}
      <div className="card mb-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-2 h-2 rounded-full bg-amber-400" />
          <span className="text-xs font-semibold text-amber-700 uppercase tracking-wide">
            Module under development
          </span>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
      </div>

      {/* Planned capabilities */}
      <div>
        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-3">
          Planned capabilities
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {capabilities.map((cap) => (
            <div
              key={cap.label}
              className="flex items-center gap-2.5 px-3 py-2.5 border border-slate-200 rounded-lg bg-white"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300 flex-shrink-0" />
              <span className="text-xs text-slate-600">{cap.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
