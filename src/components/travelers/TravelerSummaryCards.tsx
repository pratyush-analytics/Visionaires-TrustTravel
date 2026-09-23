import { Users, ShieldCheck, Clock, Plane } from 'lucide-react'

interface SummaryCardProps {
  icon: React.ReactNode
  label: string
  value: number | string
  sub: string
  iconStyle: string
}

function SummaryCard({ icon, label, value, sub, iconStyle }: SummaryCardProps) {
  return (
    <div className="card-compact flex items-start gap-3">
      <div className={`flex items-center justify-center w-9 h-9 rounded-lg flex-shrink-0 ${iconStyle}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-slate-900 leading-tight">{value}</p>
        <p className="text-xs font-medium text-slate-600 mt-0.5">{label}</p>
        <p className="text-[11px] text-slate-400 mt-0.5">{sub}</p>
      </div>
    </div>
  )
}

interface TravelerSummaryCardsProps {
  total: number
  verified: number
  pending: number
  active: number
}

export default function TravelerSummaryCards({
  total,
  verified,
  pending,
  active,
}: TravelerSummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
      <SummaryCard
        icon={<Users size={18} />}
        label="Total Travelers"
        value={total.toLocaleString()}
        sub="Registered in system"
        iconStyle="bg-brand-50 text-brand-600"
      />
      <SummaryCard
        icon={<ShieldCheck size={18} />}
        label="Verified Travelers"
        value={verified.toLocaleString()}
        sub="Demo verification passed"
        iconStyle="bg-emerald-50 text-emerald-600"
      />
      <SummaryCard
        icon={<Clock size={18} />}
        label="Pending Verification"
        value={pending.toLocaleString()}
        sub="Awaiting review"
        iconStyle="bg-amber-50 text-amber-600"
      />
      <SummaryCard
        icon={<Plane size={18} />}
        label="Active Travelers"
        value={active.toLocaleString()}
        sub="Currently travelling"
        iconStyle="bg-violet-50 text-violet-600"
      />
    </div>
  )
}
