import { ShieldCheck } from 'lucide-react';

export function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dim = size === 'lg' ? 'h-11 w-11' : size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const text = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-lg' : 'text-xl';
  return (
    <div className="flex items-center gap-2.5" role="img" aria-label="OfferTrust — Verified Recruitment">
      <div className={`relative ${dim} rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-glow`} aria-hidden="true">
        <ShieldCheck className="h-1/2 w-1/2 text-navy-960" strokeWidth={2.5} />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-300 ring-2 ring-navy-960 animate-pulse" />
      </div>
      <div className="leading-none">
        <span className={`font-display font-bold text-white ${text}`}>OfferTrust</span>
        <span className="block text-[10px] uppercase tracking-[0.18em] text-emerald-400/80 font-semibold mt-0.5">
          Verified Recruitment
        </span>
      </div>
    </div>
  );
}

const SEVERITY_LABEL: Record<string, string> = {
  low: 'Low severity',
  medium: 'Medium severity',
  high: 'High severity',
  critical: 'Critical severity',
};

export function SeverityBadge({ severity }: { severity: 'low' | 'medium' | 'high' | 'critical' }) {
  const map = {
    low: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    high: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    critical: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  } as const;
  return (
    <span className={`badge border ${map[severity]}`} role="status" aria-label={SEVERITY_LABEL[severity]}>
      {severity}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    verified: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    under_review: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    disputed: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    submitted: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  };
  const label = status.replace('_', ' ');
  return (
    <span
      className={`badge border ${map[status] ?? 'bg-navy-700 text-slate-300 border-navy-600'}`}
      role="status"
      aria-label={`Status: ${label}`}
    >
      {label}
    </span>
  );
}

export function Spinner({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <span
      className={`${className} inline-block animate-spin rounded-full border-2 border-emerald-500/30 border-t-emerald-400`}
      role="status"
      aria-label="Loading"
    />
  );
}

export function EmptyState({ icon, title, hint }: { icon: React.ReactNode; title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center" role="status">
      <div className="mb-3 text-slate-600" aria-hidden="true">{icon}</div>
      <p className="text-slate-400 font-medium">{title}</p>
      <p className="text-sm text-slate-600 mt-1">{hint}</p>
    </div>
  );
}
