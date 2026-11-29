import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Plus,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import { supabase, type CompensationRecord } from '@/lib/supabase';
import { Spinner, StatusBadge, EmptyState } from '@/components/ui';
import { toast } from '@/components/Toast';
import { sanitizeName, sanitizeDescription, validateEmail, formLimiter, getCsrfToken, verifyCsrfToken } from '@/lib/security';

export function CompensationVault() {
  const [records, setRecords] = useState<CompensationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [unlocked, setUnlocked] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('compensation_records')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      toast({ msg: 'Could not load compensation records.', type: 'error' });
    } else {
      setRecords((data as CompensationRecord[]) ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function toggleUnlock(id: string, consent: boolean) {
    if (!consent) {
      toast({ msg: 'Consent not granted for this record. Salary details stay hidden.', type: 'info' });
      return;
    }
    setUnlocked((m) => ({ ...m, [id]: !m[id] }));
  }

  return (
    <div className="animate-fade-in-up">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2 max-w-xl">
          <div className="h-9 w-9 rounded-lg bg-emerald-500/15 flex items-center justify-center shrink-0" aria-hidden="true">
            <Lock className="h-5 w-5 text-emerald-400" />
          </div>
          <p className="text-sm text-slate-400">
            Salary details are <span className="text-emerald-400 font-semibold">consent-locked</span>. A
            candidate or HR must toggle consent to reveal CTC figures.
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="btn-primary"
          aria-label="Add a new compensation record to the vault"
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Add record
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16" role="status" aria-live="polite">
          <Spinner className="h-7 w-7" />
          <span className="sr-only">Loading compensation records…</span>
        </div>
      ) : records.length === 0 ? (
        <EmptyState
          icon={<Lock className="h-10 w-10" />}
          title="No compensation records yet"
          hint="Add a verified record to start the consent-based vault."
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 list-none p-0" aria-label="Compensation records">
          {records.map((r) => (
            <li key={r.id}>
              <CompCard r={r} unlocked={!!unlocked[r.id]} onUnlock={() => toggleUnlock(r.id, r.consent_shared)} />
            </li>
          ))}
        </ul>
      )}

      {showAdd && <AddRecordModal onClose={() => setShowAdd(false)} onAdded={load} />}
    </div>
  );
}

function CompCard({
  r,
  unlocked,
  onUnlock,
}: {
  r: CompensationRecord;
  unlocked: boolean;
  onUnlock: () => void;
}) {
  const canSee = r.consent_shared && unlocked;
  return (
    <article className="card p-5 group transition hover:border-emerald-500/40">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h4 className="font-semibold text-white leading-tight">{r.role_title}</h4>
          <p className="text-sm text-slate-400 mt-0.5">{r.company_name}</p>
        </div>
        <StatusBadge status={r.verification_status} />
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
        <span className="rounded-md bg-navy-800/60 px-2 py-0.5">{r.candidate_alias}</span>
        {r.location && <span>{r.location}</span>}
        <span className="rounded-md bg-navy-800/60 px-2 py-0.5">{r.employment_type}</span>
      </div>

      {/* CTC reveal block */}
      <div className="relative rounded-xl border border-navy-700 bg-navy-950/60 p-4 mb-3 overflow-hidden">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs uppercase tracking-wider text-slate-500">Total CTC</span>
          {r.consent_shared ? (
            <Unlock className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          ) : (
            <Lock className="h-4 w-4 text-slate-600" aria-hidden="true" />
          )}
        </div>
        {canSee ? (
          <div className="animate-fade-in" aria-live="polite">
            <p className="text-2xl font-bold text-emerald-400">
              {r.currency} {Math.round(r.ctc_amount).toLocaleString('en-IN')}
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
              <Comp label="Base" v={r.components.base} cur={r.currency} />
              <Comp label="Bonus" v={r.components.bonus} cur={r.currency} />
              <Comp label="Stocks" v={r.components.stocks} cur={r.currency} />
            </div>
          </div>
        ) : (
          <div className="py-2">
            <p className="text-2xl font-bold text-slate-700 tracking-widest select-none" aria-hidden="true">
              {r.currency} • • • • • •
            </p>
            <p className="text-xs text-slate-600 mt-2">
              {r.consent_shared ? 'Tap reveal to view CTC' : 'Consent disabled by owner — CTC hidden'}
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          {r.verified_by ? (
            <>
              <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <span className="truncate max-w-[160px]">{r.verified_by}</span>
            </>
          ) : (
            <span>Unverified source</span>
          )}
        </div>
        <button
          onClick={onUnlock}
          disabled={!r.consent_shared}
          className={r.consent_shared ? 'btn-secondary !px-3 !py-1.5 !text-xs' : 'btn-ghost !px-3 !py-1.5 !text-xs cursor-not-allowed'}
          aria-label={canSee ? `Hide CTC for ${r.role_title}` : `Reveal CTC for ${r.role_title}`}
          aria-disabled={!r.consent_shared}
        >
          {canSee ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
          {canSee ? 'Hide' : 'Reveal'}
        </button>
      </div>

      {!r.consent_shared && (
        <p className="mt-2 text-[11px] text-amber-300/80 flex items-center gap-1.5" role="note">
          <Lock className="h-3 w-3" aria-hidden="true" /> Candidate has not shared consent for this CTC.
        </p>
      )}
    </article>
  );
}

function Comp({ label, v, cur }: { label: string; v?: number; cur: string }) {
  return (
    <div className="rounded-lg bg-navy-800/50 px-2 py-1.5">
      <p className="text-[10px] uppercase tracking-wider text-slate-500">{label}</p>
      <p className="text-slate-200 font-semibold text-[13px]">
        {v ? `${cur} ${(v / 100000).toFixed(1)}L` : '—'}
      </p>
    </div>
  );
}

function AddRecordModal({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [form, setForm] = useState({
    role_title: '',
    company_name: '',
    candidate_alias: '',
    ctc_amount: '',
    base: '',
    bonus: '',
    stocks: '',
    employment_type: 'full-time',
    location: '',
    verified_by: '',
    consent_shared: true,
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
    const ctc = parseFloat(form.ctc_amount);
    const errs: Record<string, string> = {};
    if (!form.role_title.trim()) errs.role_title = 'Role title is required';
    if (!form.company_name.trim()) errs.company_name = 'Company name is required';
    if (!form.candidate_alias.trim()) errs.candidate_alias = 'Candidate alias is required';
    if (isNaN(ctc) || ctc <= 0) errs.ctc_amount = 'Enter a valid positive CTC amount';
    if (form.verified_by && !validateEmail(form.verified_by) && form.verified_by.length < 3) {
      errs.verified_by = 'Verifier name looks invalid';
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast({ msg: 'Please fix the highlighted fields.', type: 'error' });
      return;
    }
    const limited = formLimiter.check('comp-add');
    if (!limited.allowed) {
      toast({ msg: `Too many submissions. Please wait ~${limited.retryAfterSec}s.`, type: 'error' });
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('compensation_records').insert({
      role_title: sanitizeName(form.role_title),
      company_name: sanitizeName(form.company_name),
      candidate_alias: sanitizeName(form.candidate_alias),
      ctc_amount: ctc,
      currency: 'INR',
      components: {
        base: form.base ? parseFloat(form.base) : undefined,
        bonus: form.bonus ? parseFloat(form.bonus) : undefined,
        stocks: form.stocks ? parseFloat(form.stocks) : undefined,
      },
      employment_type: sanitizeName(form.employment_type),
      location: form.location ? sanitizeName(form.location) : null,
      verified_by: form.verified_by ? sanitizeName(form.verified_by) : null,
      verification_status: form.verified_by ? 'verified' : 'pending',
      consent_shared: form.consent_shared,
    });
    setSaving(false);
    if (error) {
      toast({ msg: 'Failed to save record.', type: 'error' });
      return;
    }
    toast({ msg: 'Compensation record added to the vault.', type: 'success' });
    onAdded();
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-960/80 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-comp-heading"
    >
      <div
        className="card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto scrollbar-thin animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 id="add-comp-heading" className="font-semibold text-white text-lg">Add Compensation Record</h3>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300" aria-label="Close dialog">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-3" noValidate>
          <input type="hidden" name="csrf_token" value={csrfToken} readOnly aria-hidden="true" />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="comp-role" className="label">Role title</label>
              <input id="comp-role" className="input" aria-invalid={!!errors.role_title} aria-describedby={errors.role_title ? 'err-comp-role' : undefined} value={form.role_title} onChange={(e) => update('role_title', e.target.value)} placeholder="Frontend Developer (L3)" maxLength={200} />
              {errors.role_title && <p id="err-comp-role" className="text-xs text-rose-400 mt-1" role="alert">{errors.role_title}</p>}
            </div>
            <div>
              <label htmlFor="comp-company" className="label">Company</label>
              <input id="comp-company" className="input" aria-invalid={!!errors.company_name} aria-describedby={errors.company_name ? 'err-comp-company' : undefined} value={form.company_name} onChange={(e) => update('company_name', e.target.value)} placeholder="Zoho Corporation" maxLength={200} />
              {errors.company_name && <p id="err-comp-company" className="text-xs text-rose-400 mt-1" role="alert">{errors.company_name}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="comp-alias" className="label">Candidate alias</label>
              <input id="comp-alias" className="input" aria-invalid={!!errors.candidate_alias} aria-describedby={errors.candidate_alias ? 'err-comp-alias' : undefined} value={form.candidate_alias} onChange={(e) => update('candidate_alias', e.target.value)} placeholder="Candidate #A417" maxLength={200} />
              {errors.candidate_alias && <p id="err-comp-alias" className="text-xs text-rose-400 mt-1" role="alert">{errors.candidate_alias}</p>}
            </div>
            <div>
              <label htmlFor="comp-location" className="label">Location</label>
              <input id="comp-location" className="input" value={form.location} onChange={(e) => update('location', e.target.value)} placeholder="Chennai, India" maxLength={200} />
            </div>
          </div>
          <div>
            <label htmlFor="comp-ctc" className="label">Total CTC (in INR, e.g. 1250000)</label>
            <input id="comp-ctc" className="input" aria-invalid={!!errors.ctc_amount} aria-describedby={errors.ctc_amount ? 'err-comp-ctc' : undefined} value={form.ctc_amount} onChange={(e) => update('ctc_amount', e.target.value)} placeholder="1250000" inputMode="numeric" maxLength={12} />
            {errors.ctc_amount && <p id="err-comp-ctc" className="text-xs text-rose-400 mt-1" role="alert">{errors.ctc_amount}</p>}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="comp-base" className="label">Base (INR)</label>
              <input id="comp-base" className="input" value={form.base} onChange={(e) => update('base', e.target.value)} placeholder="950000" inputMode="numeric" maxLength={12} />
            </div>
            <div>
              <label htmlFor="comp-bonus" className="label">Bonus (INR)</label>
              <input id="comp-bonus" className="input" value={form.bonus} onChange={(e) => update('bonus', e.target.value)} placeholder="150000" inputMode="numeric" maxLength={12} />
            </div>
            <div>
              <label htmlFor="comp-stocks" className="label">Stocks (INR)</label>
              <input id="comp-stocks" className="input" value={form.stocks} onChange={(e) => update('stocks', e.target.value)} placeholder="150000" inputMode="numeric" maxLength={12} />
            </div>
          </div>
          <div>
            <label htmlFor="comp-verified" className="label">Verified by (leave blank = unverified)</label>
            <input id="comp-verified" className="input" aria-invalid={!!errors.verified_by} aria-describedby={errors.verified_by ? 'err-comp-verified' : undefined} value={form.verified_by} onChange={(e) => update('verified_by', e.target.value)} placeholder="Verified HR – Zoho People Ops" maxLength={200} />
            {errors.verified_by && <p id="err-comp-verified" className="text-xs text-rose-400 mt-1" role="alert">{errors.verified_by}</p>}
          </div>
          <label className="flex items-center gap-3 rounded-lg border border-navy-700 bg-navy-800/40 px-3 py-2.5 cursor-pointer mt-2">
            <input type="checkbox" checked={form.consent_shared} onChange={(e) => update('consent_shared', e.target.checked)} className="h-4 w-4 accent-emerald-500" aria-label="Grant consent to share CTC with other verified users" />
            <span className="text-sm text-slate-300 flex items-center gap-1.5">
              {form.consent_shared ? <Unlock className="h-4 w-4 text-emerald-400" aria-hidden="true" /> : <Lock className="h-4 w-4 text-slate-500" aria-hidden="true" />}
              Grant consent to share CTC with other verified users
            </span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost" aria-label="Cancel and close dialog">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary" aria-label="Save compensation record">
              {saving ? <Spinner className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              Save record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
