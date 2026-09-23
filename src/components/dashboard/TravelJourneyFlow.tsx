import {
  User,
  CalendarCheck,
  Fingerprint,
  Plane,
  Network,
  FileCode2,
  Zap,
  ArrowRight,
  ArrowDown,
  CheckCircle2,
  Clock,
} from 'lucide-react'
import type { JourneyStep, JourneyStepStatus } from '@/types'
import { JOURNEY_STEPS } from '@/lib/demo-data'
import SectionHeader from '@/components/ui/SectionHeader'

const ICON_MAP: Record<string, React.ReactNode> = {
  User:          <User size={16} />,
  CalendarCheck: <CalendarCheck size={16} />,
  Fingerprint:   <Fingerprint size={16} />,
  Plane:         <Plane size={16} />,
  Network:       <Network size={16} />,
  FileCode:      <FileCode2 size={16} />,
  Zap:           <Zap size={16} />,
}

const STATUS_STYLES: Record<JourneyStepStatus, string> = {
  Completed: 'bg-emerald-50 border-emerald-200 text-emerald-700',
  Verified:  'bg-brand-50 border-brand-200 text-brand-700',
  Recorded:  'bg-violet-50 border-violet-200 text-violet-700',
  Ready:     'bg-amber-50 border-amber-200 text-amber-700',
  Pending:   'bg-slate-50 border-slate-200 text-slate-500',
}

const ICON_BG: Record<JourneyStepStatus, string> = {
  Completed: 'bg-emerald-100 text-emerald-600',
  Verified:  'bg-brand-100 text-brand-600',
  Recorded:  'bg-violet-100 text-violet-600',
  Ready:     'bg-amber-100 text-amber-600',
  Pending:   'bg-slate-100 text-slate-400',
}

function StepCard({ step, isLast }: { step: JourneyStep; isLast: boolean }) {
  const icon = ICON_MAP[step.icon] ?? <Zap size={16} />
  const cardStyle = STATUS_STYLES[step.status]
  const iconBg = ICON_BG[step.status]
  const isDone = step.status === 'Completed' || step.status === 'Verified' || step.status === 'Recorded'

  return (
    <>
      {/* Card */}
      <div className={`flex-1 min-w-[130px] border rounded-xl p-3 ${cardStyle}`}>
        <div className="flex items-start justify-between mb-2">
          <div className={`flex items-center justify-center w-8 h-8 rounded-lg ${iconBg} flex-shrink-0`}>
            {icon}
          </div>
          {isDone ? (
            <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0" />
          ) : (
            <Clock size={14} className="text-slate-400 flex-shrink-0" />
          )}
        </div>
        <p className="text-xs font-semibold text-current leading-tight mb-1">{step.title}</p>
        <p className="text-[10px] text-current opacity-75 leading-relaxed hidden sm:block">
          {step.description}
        </p>
        <span className="inline-block mt-1.5 text-[9px] font-bold uppercase tracking-wider opacity-80">
          {step.status}
        </span>
      </div>

      {/* Arrow between steps */}
      {!isLast && (
        <>
          {/* Desktop: right arrow */}
          <div className="hidden lg:flex items-center flex-shrink-0 text-slate-300 px-1">
            <ArrowRight size={16} />
          </div>
          {/* Mobile/tablet: down arrow */}
          <div className="flex lg:hidden justify-center text-slate-300 py-0.5">
            <ArrowDown size={16} />
          </div>
        </>
      )}
    </>
  )
}

export default function TravelJourneyFlow() {
  return (
    <div className="card">
      <SectionHeader
        title="Verified Travel Journey"
        subtitle="End-to-end flow from booking to automated action — demo data"
      />
      {/* Desktop: horizontal | Mobile: vertical */}
      <div className="flex flex-col lg:flex-row lg:items-stretch gap-0">
        {JOURNEY_STEPS.map((step, i) => (
          <StepCard key={step.id} step={step} isLast={i === JOURNEY_STEPS.length - 1} />
        ))}
      </div>
    </div>
  )
}
