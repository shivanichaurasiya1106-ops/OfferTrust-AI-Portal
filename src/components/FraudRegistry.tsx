import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Flag,
  Link2,
  Plus,
  Search,
  ShieldAlert,
  ShieldX,
  X,
} from 'lucide-react';
import { supabase, type BlacklistedEntity, type FraudReport } from '@/lib/supabase';
import { EmptyState, SeverityBadge, Spinner, StatusBadge } from '@/components/ui';
import { toast } from '@/components/Toast';
import {
  sanitizeName,
  sanitizeDescription,
  sanitizeText,
  validateEmail,
  formLimiter,
  getCsrfToken,
  verifyCsrfToken,
} from '@/lib/security';

type Tab = 'registry' | 'report';

export function FraudRegistry() {
  const [tab, setTab] = useState<Tab>('registry');
  const [entities, setEntities] = useState<BlacklistedEntity[]>([]);
  const [reports, setReports] = useState<FraudReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'recruiter' | 'company' | 'domain'>('all');

  const load = useCallback(async () => {
    setLoading(true);
    const [e, r] = await Promise.all([
      supabase.from('blacklisted_entities').select('*').order('reported_at', { ascending: false }),
      supabase.from('fraud_reports').select('*').order('created_at', { ascending: false }),
    ]);
    if (e.error || r.error) {
      toast({ msg: 'Could not load registry data.', type: 'error' });
    } else {
      setEntities((e.data as BlacklistedEntity[]) ?? []);
      setReports((r.data as FraudReport[]) ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entities.filter((e) => {
      if (filterType !== 'all' && e.entity_type !== filterType) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        (e.identifier ?? '').toLowerCase().includes(q) ||
        (e.industry ?? '').toLowerCase().includes(q) ||
        (e.country ?? '').toLowerCase().includes(q)
      );
    });
  }, [entities, query, filterType]);

  return (
    <div className="animate-fade-in-up">
      <div className="flex flex-wrap gap-2 mb-5" role="tablist" aria-label="Fraud registry sections">
        <TabButton active={tab === 'registry'} onClick={() => setTab('registry')} icon={<ShieldAlert className="h-4 w-4" />} controls="registry-panel">
          Blacklist Registry
        </TabButton>
        <TabButton active={tab === 'report'} onClick={() => setTab('report')} icon={<Flag className="h-4 w-4" />} controls="report-panel">
          Report Fraud
        </TabButton>
      </div>

      {tab === 'registry' && (
        <div id="registry-panel" role="tabpanel" aria-label="Blacklisted entities">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" aria-hidden="true" />
              <label htmlFor="registry-search" className="sr-only">Search blacklisted entities</label>
              <input
                id="registry-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, email, domain, industry…"
                className="input pl-9"
                aria-describedby="registry-count"
              />
            </div>
            <div className="flex gap-1.5 rounded-lg border border-navy-700 bg-navy-800/40 p-1" role="group" aria-label="Filter by entity type">
              {(['all', 'recruiter', 'company', 'domain'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  aria-pressed={filterType === t}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition ${
                    filterType === t ? 'bg-emerald-500 text-navy-960' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <p id="registry-count" className="sr-only" aria-live="polite">
            {filtered.length} {filtered.length === 1 ? 'entity' : 'entities'} found
          </p>

          {loading ? (
            <div className="flex justify-center py-16" role="status" aria-live="polite">
              <Spinner className="h-7 w-7" />
              <span className="sr-only">Loading blacklisted entities…</span>
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<ShieldX className="h-10 w-10" />}
              title="No blacklisted entities match your search"
              hint="Try a different keyword, or switch the filter."
            />
          ) : (
            <ul className="grid gap-4 md:grid-cols-2 list-none p-0" aria-label="Blacklisted entities">
              {filtered.map((e) => (
                <li key={e.id}>
                  <RegistryCard e={e} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === 'report' && (
        <div id="report-panel" role="tabpanel" aria-label="Report recruitment fraud">
          <ReportForm reports={reports} onSubmitted={load} />
        </div>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
  controls,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
  controls: string;
}) {
  return (
    <button
      role="tab"
      aria-selected={active}
      aria-controls={controls}
      onClick={onClick}
      className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
        active
          ? 'bg-emerald-500 text-navy-960 shadow-glow'
          : 'border border-navy-700 bg-navy-800/40 text-slate-300 hover:border-emerald-500/40 hover:text-white'
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

function RegistryCard({ e }: { e: BlacklistedEntity }) {
  return (
    <article className="card p-5 transition hover:border-rose-500/40">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 rounded-lg bg-rose-500/15 flex items-center justify-center shrink-0" aria-hidden="true">
            <ShieldX className="h-5 w-5 text-rose-400" />
          </div>
          <div>
            <h4 className="font-semibold text-white leading-tight">{e.name}</h4>
            <p className="text-xs text-slate-500 capitalize">{e.entity_type}</p>
          </div>
        </div>
        <SeverityBadge severity={e.severity} />
      </div>

      {e.identifier && (
        <p className="text-xs text-slate-400 font-mono bg-navy-950/50 rounded-md px-2.5 py-1.5 inline-block mb-3">
          {e.identifier}
        </p>
      )}

      <p className="text-sm text-slate-300 leading-relaxed mb-3">{e.summary}</p>

      <div className="flex flex-wrap gap-2 text-xs text-slate-500 mb-3">
        {e.country && <span className="rounded-md bg-navy-800/60 px-2 py-0.5">{e.country}</span>}
        {e.industry && <span className="rounded-md bg-navy-800/60 px-2 py-0.5">{e.industry}</span>}
        <span className="rounded-md bg-navy-800/60 px-2 py-0.5">{e.reported_count} reports</span>
        <span className="rounded-md bg-navy-800/60 px-2 py-0.5">{e.evidence_count} evidence items</span>
      </div>

      {e.evidence_links.length > 0 && (
        <div className="border-t border-navy-700/60 pt-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1.5">Evidence</p>
          <ul className="space-y-1">
            {e.evidence_links.map((l, i) => (
              <li key={i} className="flex items-start gap-1.5 text-xs text-slate-400">
                <Link2 className="h-3.5 w-3.5 shrink-0 text-emerald-400/70 mt-0.5" aria-hidden="true" />
                <span>{l}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between">
        <StatusBadge status={e.status} />
        <span className="text-[11px] text-slate-600">
          reported {timeAgo(e.reported_at)}
        </span>
      </div>
    </article>
  );
}

function ReportForm({ reports, onSubmitted }: { reports: FraudReport[]; onSubmitted: () => void }) {
  const [showForm, setShowForm] = useState(false);
  return (
    <div>
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          {!showForm ? (
            <div className="card p-8 text-center">
              <div className="mx-auto h-14 w-14 rounded-full bg-rose-500/15 flex items-center justify-center mb-4" aria-hidden="true">
                <Flag className="h-7 w-7 text-rose-400" />
              </div>
              <h3 className="font-semibold text-white text-lg">Report recruitment fraud</h3>
              <p className="text-sm text-slate-400 mt-2 max-w-md mx-auto">
                Help the community by reporting fake recruiters, fraudulent companies, or scam domains.
                All reports are reviewed and, once verified, added to the public blacklist.
              </p>
              <button
                onClick={() => setShowForm(true)}
                className="btn-primary mt-5"
                aria-label="Open the new fraud report form"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> New fraud report
              </button>
            </div>
          ) : (
            <ReportFormFields onSubmitted={() => { onSubmitted(); setShowForm(false); }} onCancel={() => setShowForm(false)} />
          )}
        </div>

        <aside className="lg:col-span-2" aria-label="Recent community reports">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Recent community reports ({reports.length})
          </p>
          <div className="space-y-3 max-h-[520px] overflow-y-auto scrollbar-thin pr-1">
            {reports.length === 0 ? (
              <p className="text-sm text-slate-600">No reports yet.</p>
            ) : (
              <ul className="space-y-3 list-none p-0">
                {reports.map((r) => (
                  <li key={r.id}>
                    <div className="card p-4">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <h4 className="font-semibold text-white text-sm">{r.entity_name}</h4>
                        <StatusBadge status={r.status} />
                      </div>
                      <p className="text-xs text-slate-500 mb-2">
                        {r.fraud_type.replace('_', ' ')} · by {r.reporter_name}
                      </p>
                      <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">{r.description}</p>
                      <p className="text-[11px] text-slate-600 mt-2">{timeAgo(r.created_at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function ReportFormFields({ onSubmitted, onCancel }: { onSubmitted: () => void; onCancel: () => void }) {
  const [form, setForm] = useState({
    reporter_name: '',
    reporter_email: '',
    entity_name: '',
    entity_contact: '',
    entity_type: 'recruiter',
    fraud_type: 'fake_offer',
    description: '',
    evidence_links: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const csrfToken = getCsrfToken();

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: '' }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!verifyCsrfToken(csrfToken)) {
      toast({ msg: 'Security token invalid. Please reload the page.', type: 'error' });
      return;
    }
    const errs: Record<string, string> = {};
    if (!form.reporter_name.trim()) errs.reporter_name = 'Your name is required';
    if (!validateEmail(form.reporter_email)) errs.reporter_email = 'A valid email is required';
    if (!form.entity_name.trim()) errs.entity_name = 'Entity name is required';
    if (form.description.trim().length < 10) errs.description = 'Please describe what happened (min 10 chars)';
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast({ msg: 'Please fix the highlighted fields.', type: 'error' });
      return;
    }
    const limited = formLimiter.check('fraud-report');
    if (!limited.allowed) {
      toast({ msg: `Too many reports. Please wait ~${limited.retryAfterSec}s before submitting again.`, type: 'error' });
      return;
    }
    setSaving(true);
    const evidence = form.evidence_links
      .split('\n')
      .map((s) => sanitizeText(s.trim()))
      .filter(Boolean);
    const { error } = await supabase.from('fraud_reports').insert({
      reporter_name: sanitizeName(form.reporter_name),
      reporter_email: form.reporter_email.trim(),
      entity_name: sanitizeName(form.entity_name),
      entity_contact: form.entity_contact ? sanitizeName(form.entity_contact) : null,
      entity_type: form.entity_type,
      fraud_type: form.fraud_type,
      description: sanitizeDescription(form.description),
      evidence_links: evidence,
      status: 'submitted',
    });
    setSaving(false);
    if (error) {
      toast({ msg: 'Could not submit report. Please try again.', type: 'error' });
      return;
    }
    toast({ msg: 'Report submitted. It will be reviewed before being added to the blacklist.', type: 'success' });
    onSubmitted();
  }

  return (
    <div className="card p-6 animate-scale-in">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-white text-lg">New Fraud Report</h3>
        <button onClick={onCancel} className="text-slate-500 hover:text-slate-300" aria-label="Cancel report form">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <input type="hidden" name="csrf_token" value={csrfToken} readOnly aria-hidden="true" />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="r-name" className="label">Your name</label>
            <input id="r-name" className="input" aria-invalid={!!errors.reporter_name} aria-describedby={errors.reporter_name ? 'err-r-name' : undefined} value={form.reporter_name} onChange={(e) => update('reporter_name', e.target.value)} placeholder="Ananya Verma" maxLength={200} />
            {errors.reporter_name && <p id="err-r-name" className="text-xs text-rose-400 mt-1" role="alert">{errors.reporter_name}</p>}
          </div>
          <div>
            <label htmlFor="r-email" className="label">Your email</label>
            <input id="r-email" className="input" type="email" aria-invalid={!!errors.reporter_email} aria-describedby={errors.reporter_email ? 'err-r-email' : undefined} value={form.reporter_email} onChange={(e) => update('reporter_email', e.target.value)} placeholder="you@example.com" maxLength={254} />
            {errors.reporter_email && <p id="err-r-email" className="text-xs text-rose-400 mt-1" role="alert">{errors.reporter_email}</p>}
          </div>
        </div>
        <div>
          <label htmlFor="r-entity" className="label">Entity / recruiter name</label>
          <input id="r-entity" className="input" aria-invalid={!!errors.entity_name} aria-describedby={errors.entity_name ? 'err-r-entity' : undefined} value={form.entity_name} onChange={(e) => update('entity_name', e.target.value)} placeholder="Rohit Sharma (Fake Recruiter)" maxLength={200} />
          {errors.entity_name && <p id="err-r-entity" className="text-xs text-rose-400 mt-1" role="alert">{errors.entity_name}</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="r-contact" className="label">Contact (email/phone)</label>
            <input id="r-contact" className="input" value={form.entity_contact} onChange={(e) => update('entity_contact', e.target.value)} placeholder="rohit.hr@quickhire-now.com" maxLength={200} />
          </div>
          <div>
            <label htmlFor="r-etype" className="label">Entity type</label>
            <select id="r-etype" className="input" value={form.entity_type} onChange={(e) => update('entity_type', e.target.value)}>
              <option value="recruiter">Recruiter</option>
              <option value="company">Company</option>
              <option value="domain">Domain</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="r-ftype" className="label">Fraud type</label>
          <select id="r-ftype" className="input" value={form.fraud_type} onChange={(e) => update('fraud_type', e.target.value)}>
            <option value="fake_offer">Fake offer letter</option>
            <option value="registration_fee">Registration fee demand</option>
            <option value="security_deposit">Security deposit scam</option>
            <option value="identity_theft">Identity / KYC theft</option>
            <option value="impersonation">Recruiter impersonation</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label htmlFor="r-desc" className="label">What happened?</label>
          <textarea id="r-desc" className="input" rows={4} aria-invalid={!!errors.description} aria-describedby={errors.description ? 'err-r-desc' : undefined} value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="Describe the incident in detail…" maxLength={4000} />
          {errors.description && <p id="err-r-desc" className="text-xs text-rose-400 mt-1" role="alert">{errors.description}</p>}
        </div>
        <div>
          <label htmlFor="r-evidence" className="label">Evidence (one per line)</label>
          <textarea id="r-evidence" className="input" rows={3} value={form.evidence_links} onChange={(e) => update('evidence_links', e.target.value)} placeholder={"Screenshot of WhatsApp fee demand\nFake offer letter PDF"} maxLength={4000} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onCancel} className="btn-ghost" aria-label="Cancel report">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary" aria-label="Submit fraud report">
            {saving ? <Spinner className="h-4 w-4" /> : <Flag className="h-4 w-4" aria-hidden="true" />}
            Submit report
          </button>
        </div>
      </form>
    </div>
  );
}

function timeAgo(iso: string): string {
  const d = Date.now() - new Date(iso).getTime();
  const days = Math.floor(d / 86400000);
  if (days >= 1) return `${days}d ago`;
  const hrs = Math.floor(d / 3600000);
  if (hrs >= 1) return `${hrs}h ago`;
  const mins = Math.floor(d / 60000);
  return `${Math.max(1, mins)}m ago`;
}
