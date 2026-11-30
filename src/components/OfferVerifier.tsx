import { useCallback, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Hash,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { analyzeOfferLetter, SAMPLE_OFFERS, type ScanResult } from '@/lib/offerAnalyzer';
import { offerScanSchema, validateForm } from '@/lib/schemas';
import { Spinner } from '@/components/ui';
import { sanitizeText, sha256, scanLimiter } from '@/lib/security';
import { toast } from '@/components/Toast';

type Phase = 'idle' | 'scanning' | 'done';

export function OfferVerifier() {
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [result, setResult] = useState<ScanResult | null>(null);
  const [hash, setHash] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const runScan = useCallback(async () => {
    const trimmed = text.trim();
    const validation = validateForm(offerScanSchema, { text: trimmed });
    if (!validation.success) {
      toast({ msg: validation.errors.text ?? 'Offer text is too short to scan.', type: 'error' });
      return;
    }
    const limited = scanLimiter.check('offer-scan');
    if (!limited.allowed) {
      toast({
        msg: `Rate limit reached. Please wait ~${limited.retryAfterSec}s before scanning again.`,
        type: 'error',
      });
      return;
    }
    setPhase('scanning');
    setResult(null);
    setHash(null);
    const fingerprint = await sha256(sanitizeText(trimmed));
    setHash(fingerprint);
    setTimeout(() => {
      setResult(analyzeOfferLetter(trimmed));
      setPhase('done');
    }, 1400);
  }, [text]);

  const loadSample = useCallback((t: string, label?: string) => {
    setText(t);
    setFileName(label ? `sample: ${label}` : null);
    setResult(null);
    setHash(null);
    setPhase('idle');
  }, []);

  const onFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({ msg: 'File is too large (max 5 MB).', type: 'error' });
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setText(content.slice(0, 12000));
      setResult(null);
      setHash(null);
      setPhase('idle');
    };
    reader.readAsText(file);
  }, []);

  const clearAll = useCallback(() => {
    setText('');
    setResult(null);
    setHash(null);
    setFileName(null);
    setPhase('idle');
    if (fileRef.current) fileRef.current.value = '';
  }, []);

  const scoreColor = useMemo(
    () =>
      result?.verdict === 'danger'
        ? 'text-rose-400'
        : result?.verdict === 'caution'
          ? 'text-amber-400'
          : 'text-emerald-400',
    [result?.verdict],
  );

  const ringColor = useMemo(
    () =>
      result?.verdict === 'danger'
        ? 'stroke-rose-400'
        : result?.verdict === 'caution'
          ? 'stroke-amber-400'
          : 'stroke-emerald-400',
    [result?.verdict],
  );

  const circumference = 2 * Math.PI * 52;
  const dashOffset = useMemo(
    () => circumference * (1 - (result?.trustScore ?? 0) / 100),
    [result?.trustScore, circumference],
  );

  const verdictLabel = useMemo(
    () =>
      result?.verdict === 'danger'
        ? 'High risk — likely fraudulent offer'
        : result?.verdict === 'caution'
          ? 'Caution — red flags detected'
          : 'Likely safe — structurally legitimate',
    [result?.verdict],
  );

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Input panel */}
      <section className="card p-5 lg:col-span-3 animate-fade-in-up" aria-labelledby="offer-input-heading">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-emerald-500/15 flex items-center justify-center" aria-hidden="true">
              <ScanLine className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <h3 id="offer-input-heading" className="font-semibold text-white">Offer Letter Input</h3>
              <p className="text-xs text-slate-500">Paste text or upload a .txt offer document</p>
            </div>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".txt,.text,.md"
            onChange={onFile}
            className="hidden"
            aria-label="Upload offer letter document"
          />
          <button onClick={() => fileRef.current?.click()} className="btn-secondary" aria-label="Upload an offer letter document from your device">
            <Upload className="h-4 w-4" aria-hidden="true" /> Upload document
          </button>
        </div>

        {fileName && (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-navy-700 bg-navy-800/50 px-3 py-2 text-xs">
            <FileText className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <span className="text-slate-300 truncate flex-1">{fileName}</span>
            <button
              onClick={() => {
                setFileName(null);
                setText('');
                if (fileRef.current) fileRef.current.value = '';
              }}
              className="text-slate-500 hover:text-slate-300"
              aria-label="Remove uploaded file"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <label htmlFor="offer-textarea" className="sr-only">Offer letter text</label>
        <textarea
          id="offer-textarea"
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste the full offer letter text here…"
          rows={11}
          maxLength={12000}
          className="input scrollbar-thin resize-none font-mono text-[13px] leading-relaxed"
          aria-describedby="offer-char-count"
        />

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            onClick={runScan}
            disabled={text.trim().length < 30 || phase === 'scanning'}
            className="btn-primary"
            aria-label="Run the AI offer-letter verification scan"
          >
            {phase === 'scanning' ? (
              <>
                <Spinner className="h-4 w-4" /> Analyzing…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" /> Verify with AI
              </>
            )}
          </button>
          <button onClick={clearAll} className="btn-ghost" aria-label="Clear the offer letter text and results">
            Clear
          </button>
          <span id="offer-char-count" className="ml-auto text-xs text-slate-500" aria-live="polite">{text.length} characters</span>
        </div>

        {/* Sample offers */}
        <div className="mt-5 border-t border-navy-700/60 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Try a sample offer
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Sample offer letters">
            {SAMPLE_OFFERS.map((s) => (
              <button
                key={s.label}
                onClick={() => loadSample(s.text, s.label)}
                className="rounded-lg border border-navy-700 bg-navy-800/40 px-3 py-1.5 text-xs text-slate-300 transition hover:border-emerald-500/50 hover:text-white"
                aria-label={`Load sample: ${s.label}`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Results panel */}
      <section
        className="card p-5 lg:col-span-2 animate-fade-in-up min-h-[360px]"
        aria-labelledby="trust-score-heading"
        aria-live="polite"
      >
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="h-5 w-5 text-emerald-400" aria-hidden="true" />
          <h3 id="trust-score-heading" className="font-semibold text-white">AI Trust Score</h3>
        </div>

        {phase === 'scanning' && <ScanningState />}

        {phase === 'done' && result && (
          <div className="animate-fade-in-up">
            <div className="flex flex-col items-center mb-5">
              <div className="relative h-32 w-32" role="img" aria-label={`Trust score ${result.trustScore} out of 100. ${verdictLabel}`}>
                <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                  <circle cx="60" cy="60" r="52" className="stroke-navy-700" strokeWidth="10" fill="none" />
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    className={ringColor}
                    strokeWidth="10"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    style={{ transition: 'stroke-dashoffset 1s ease-out' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={`text-4xl font-bold ${scoreColor}`} aria-hidden="true">{result.trustScore}</span>
                  <span className="text-[10px] uppercase tracking-widest text-slate-500" aria-hidden="true">/ 100</span>
                </div>
              </div>
              <VerdictPill verdict={result.verdict} />
            </div>

            <p className="text-sm text-slate-300 leading-relaxed mb-4">{result.summary}</p>

            {hash && (
              <div className="mb-3 flex items-start gap-2 rounded-lg border border-navy-700 bg-navy-800/40 px-3 py-2">
                <Hash className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">SHA-256 fingerprint</p>
                  <p className="text-[11px] font-mono text-slate-400 break-all">{hash.slice(0, 40)}…</p>
                </div>
              </div>
            )}

            {result.duplicateHint && (
              <div
                className="mb-3 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
                role="alert"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>Possible duplicate/template offer — the content is very short and generic.</span>
              </div>
            )}

            {result.flags.length > 0 && (
              <div className="mb-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-rose-400/90 mb-2">
                  Red flags ({result.flags.length})
                </p>
                <ul className="space-y-2">
                  {result.flags.map((f) => (
                    <li key={f.id} className="flex items-start gap-2 text-xs">
                      <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="text-slate-200 font-medium">{f.label}</p>
                        <p className="text-slate-500">{f.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.positives.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400/90 mb-2">
                  Positive signals
                </p>
                <ul className="space-y-1.5">
                  {result.positives.map((p, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" aria-hidden="true" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {phase === 'idle' && <IdleResult />}
      </section>
    </div>
  );
}

function ScanningState() {
  return (
    <div className="flex flex-col items-center justify-center py-16" role="status" aria-live="polite">
      <div className="relative mb-4" aria-hidden="true">
        <div className="h-16 w-16 rounded-full border-2 border-emerald-500/20" />
        <div className="absolute inset-0 h-16 w-16 rounded-full border-2 border-transparent border-t-emerald-400 animate-spin" />
        <ScanLine className="absolute inset-0 m-auto h-6 w-6 text-emerald-400" />
      </div>
      <p className="text-sm text-slate-400">Scanning patterns, domain signals &amp; red flags…</p>
      <span className="sr-only">Analysis in progress, please wait.</span>
    </div>
  );
}

function IdleResult() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="h-16 w-16 rounded-full bg-navy-800 flex items-center justify-center mb-3" aria-hidden="true">
        <ShieldCheck className="h-7 w-7 text-slate-600" />
      </div>
      <p className="text-slate-400 text-sm font-medium">No scan yet</p>
      <p className="text-xs text-slate-600 mt-1 max-w-[220px]">
        Paste an offer letter and run the verifier to see a trust score and red-flag breakdown.
      </p>
    </div>
  );
}

function VerdictPill({ verdict }: { verdict: ScanResult['verdict'] }) {
  const map = {
    safe: { icon: <ShieldCheck className="h-3.5 w-3.5" />, cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', label: 'Likely Safe' },
    caution: { icon: <AlertTriangle className="h-3.5 w-3.5" />, cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30', label: 'Caution' },
    danger: { icon: <ShieldAlert className="h-3.5 w-3.5" />, cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30', label: 'High Risk' },
  } as const;
  const v = map[verdict];
  return (
    <span className={`badge border mt-3 ${v.cls}`} role="status" aria-label={`Verdict: ${v.label}`}>
      {v.icon} {v.label}
    </span>
  );
}
