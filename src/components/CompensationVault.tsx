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
          <div className="h-9 w-9 rounded-lg bg-emerald-500/15 flex items-center justify-center shrink-0">
            <Lock className="h-5 w-5 text-emerald-400" />
          </div>
          <p className="text-sm text-slate-400">
            Salary details are <span className="text-emerald-400 font-semibold">consent-locked</span>. A
            candidate or HR must toggle consent to reveal CTC figures.
          </p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Add record
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-7 w-7" />
        </div>
      ) : records.length === 0 ? (
        <EmptyState
          icon={<Lock className="h-10 w-10" />}
          title="No compensation records yet"
          hint="Add a verified record to start the consent-based vault."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {records.map((r) => (
            <CompCard key={r.id} r={r} unlocked={!!unlocked[r.id]} onUnlock={() => toggleUnlock(r.id, r.consent_shared)} />
          ))}
        </div>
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
    <div className="card p-5 group transition hover:border-emerald-500/40">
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
            <Unlock className="h-4 w-4 text-emerald-400" />
          ) : (
            <Lock className="h-4 w-4 text-slate-600" />
          )}
        </div>
        {canSee ? (
          <div className="animate-fade-in">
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
            <p className="text-2xl font-bold text-slate-700 tracking-widest select-none">
              {r.currency} • • • • • •
            </p>
            <p className="text-xs text-slate-600 mt-2">
              {r.consent_shared ? 'Tap unlock to view' : 'Consent disabled by owner'}
            </p>
          </div>
        )}
        {!canSee && r.consent_shared && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent to-navy-950/80 flex items-end justify-center pb-3">
            <span className="pointer-events-auto"></span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          {r.verified_by ? (
            <>
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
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
        >
          {canSee ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {canSee ? 'Hide' : 'Reveal'}
        </button>
      </div>

      {!r.consent_shared && (
        <p className="mt-2 text-[11px] text-amber-300/80 flex items-center gap-1.5">
          <Lock className="h-3 w-3" /> Candidate has not shared consent for this CTC.
        </p>
      )}
    </div>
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
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const ctc = parseFloat(form.ctc_amount);
    if (!form.role_title || !form.company_name || !form.candidate_alias || isNaN(ctc)) {
      toast({ msg: 'Please fill role, company, candidate alias and CTC.', type: 'error' });
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('compensation_records').insert({
      role_title: form.role_title,
      company_name: form.company_name,
      candidate_alias: form.candidate_alias,
      ctc_amount: ctc,
      currency: 'INR',
      components: {
        base: form.base ? parseFloat(form.base) : undefined,
        bonus: form.bonus ? parseFloat(form.bonus) : undefined,
        stocks: form.stocks ? parseFloat(form.stocks) : undefined,
      },
      employment_type: form.employment_type,
      location: form.location || null,
      verified_by: form.verified_by || null,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-960/80 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div
        className="card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto scrollbar-thin animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-white text-lg">Add Compensation Record</h3>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Role title</label>
              <input className="input" value={form.role_title} onChange={(e) => setForm({ ...form, role_title: e.target.value })} placeholder="Frontend Developer (L3)" />
            </div>
            <div>
              <label className="label">Company</label>
              <input className="input" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} placeholder="Zoho Corporation" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Candidate alias</label>
              <input className="input" value={form.candidate_alias} onChange={(e) => setForm({ ...form, candidate_alias: e.target.value })} placeholder="Candidate #A417" />
            </div>
            <div>
              <label className="label">Location</label>
              <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Chennai, India" />
            </div>
          </div>
          <div>
            <label className="label">Total CTC (in INR, e.g. 1250000)</label>
            <input className="input" value={form.ctc_amount} onChange={(e) => setForm({ ...form, ctc_amount: e.target.value })} placeholder="1250000" inputMode="numeric" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Base (INR)</label>
              <input className="input" value={form.base} onChange={(e) => setForm({ ...form, base: e.target.value })} placeholder="950000" inputMode="numeric" />
            </div>
            <div>
              <label className="label">Bonus (INR)</label>
              <input className="input" value={form.bonus} onChange={(e) => setForm({ ...form, bonus: e.target.value })} placeholder="150000" inputMode="numeric" />
            </div>
            <div>
              <label className="label">Stocks (INR)</label>
              <input className="input" value={form.stocks} onChange={(e) => setForm({ ...form, stocks: e.target.value })} placeholder="150000" inputMode="numeric" />
            </div>
          </div>
          <div>
            <label className="label">Verified by (leave blank = unverified)</label>
            <input className="input" value={form.verified_by} onChange={(e) => setForm({ ...form, verified_by: e.target.value })} placeholder="Verified HR – Zoho People Ops" />
          </div>
          <label className="flex items-center gap-3 rounded-lg border border-navy-700 bg-navy-800/40 px-3 py-2.5 cursor-pointer mt-2">
            <input type="checkbox" checked={form.consent_shared} onChange={(e) => setForm({ ...form, consent_shared: e.target.checked })} className="h-4 w-4 accent-emerald-500" />
            <span className="text-sm text-slate-300 flex items-center gap-1.5">
              {form.consent_shared ? <Unlock className="h-4 w-4 text-emerald-400" /> : <Lock className="h-4 w-4 text-slate-500" />}
              Grant consent to share CTC with other verified users
            </span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Spinner className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
              Save record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
