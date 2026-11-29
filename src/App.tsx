import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Database,
  Flag,
  Github,
  Lock,
  ScanLine,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Twitter,
  Users,
} from 'lucide-react';
import { Logo } from '@/components/ui';
import { ToastHost } from '@/components/Toast';
import { OfferVerifier } from '@/components/OfferVerifier';
import { CompensationVault } from '@/components/CompensationVault';
import { FraudRegistry } from '@/components/FraudRegistry';
import { supabase } from '@/lib/supabase';

type Section = 'verifier' | 'vault' | 'registry';

export default function App() {
  const [section, setSection] = useState<Section>('verifier');
  const [stats, setStats] = useState({ blacklist: 0, reports: 0, compRecords: 0 });

  useEffect(() => {
    (async () => {
      const [b, r, c] = await Promise.all([
        supabase.from('blacklisted_entities').select('*', { count: 'exact', head: true }),
        supabase.from('fraud_reports').select('*', { count: 'exact', head: true }),
        supabase.from('compensation_records').select('*', { count: 'exact', head: true }),
      ]);
      setStats({
        blacklist: b.count ?? 0,
        reports: r.count ?? 0,
        compRecords: c.count ?? 0,
      });
    })();
  }, []);

  return (
    <div className="min-h-screen">
      <ToastHost />
      <Header section={section} setSection={setSection} />
      <main>
        {section === 'verifier' && <Hero stats={stats} />}
        <SectionContent section={section} />
      </main>
      <Footer />
    </div>
  );
}

function Header({ section, setSection }: { section: Section; setSection: (s: Section) => void }) {
  const navs: { id: Section; label: string; icon: React.ReactNode }[] = [
    { id: 'verifier', label: 'Offer Verifier', icon: <ScanLine className="h-4 w-4" /> },
    { id: 'vault', label: 'Compensation Vault', icon: <Lock className="h-4 w-4" /> },
    { id: 'registry', label: 'Fraud Registry', icon: <Flag className="h-4 w-4" /> },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-navy-700/50 bg-navy-960/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <button onClick={() => setSection('verifier')} className="shrink-0">
          <Logo />
        </button>
        <nav className="hidden md:flex items-center gap-1">
          {navs.map((n) => (
            <button
              key={n.id}
              onClick={() => setSection(n.id)}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                section === n.id
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'text-slate-400 hover:text-white hover:bg-navy-800/60'
              }`}
            >
              {n.icon}
              {n.label}
            </button>
          ))}
        </nav>
        <a
          href="#verifier"
          onClick={(e) => { e.preventDefault(); setSection('verifier'); }}
          className="btn-primary !px-3.5 !py-2 hidden sm:inline-flex"
        >
          <Sparkles className="h-4 w-4" /> Try now
        </a>
      </div>
      {/* mobile nav */}
      <div className="md:hidden border-t border-navy-700/50 px-4 py-2 flex gap-1 overflow-x-auto scrollbar-thin">
        {navs.map((n) => (
          <button
            key={n.id}
            onClick={() => setSection(n.id)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
              section === n.id ? 'bg-emerald-500/15 text-emerald-300' : 'text-slate-400'
            }`}
          >
            {n.icon}
            {n.label}
          </button>
        ))}
      </div>
    </header>
  );
}

function Hero({ stats }: { stats: { blacklist: number; reports: number; compRecords: number } }) {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-10 right-[10%] h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute bottom-0 left-[5%] h-72 w-72 rounded-full bg-navy-500/20 blur-3xl" />
      </div>
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-16 pb-12 sm:pt-24 sm:pb-16">
        <div className="flex flex-col items-center text-center max-w-3xl mx-auto">
          <span className="badge border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 mb-5 animate-fade-in-up">
            <ShieldCheck className="h-3.5 w-3.5" /> Transparent &amp; Verified Recruitment
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.08] animate-fade-in-up">
            Don't trust an offer letter
            <br />
            until <span className="text-gradient">OfferTrust</span> verifies it.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-400 leading-relaxed max-w-2xl animate-fade-in-up">
            An AI-powered portal that detects fake job offers, guards compensation data behind
            consent, and maintains a public registry of blacklisted fraudulent recruiters — all
            backed by verified evidence.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 animate-fade-in-up">
            <a href="#verifier" className="btn-primary !px-5 !py-3">
              <ScanLine className="h-4 w-4" /> Verify an offer letter
            </a>
            <a href="#registry" className="btn-secondary !px-5 !py-3">
              <Flag className="h-4 w-4" /> Browse blacklist registry
            </a>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-14 grid grid-cols-2 sm:grid-cols-3 gap-4 max-w-3xl mx-auto animate-fade-in-up">
          <StatCard icon={<ShieldCheck className="h-5 w-5" />} value={stats.blacklist} label="Blacklisted entities" />
          <StatCard icon={<Flag className="h-5 w-5" />} value={stats.reports} label="Fraud reports filed" />
          <StatCard icon={<Lock className="h-5 w-5" />} value={stats.compRecords} label="Vaulted CTC records" />
        </div>

        {/* Trust pillars */}
        <div className="mt-14 grid gap-5 sm:grid-cols-3 max-w-5xl mx-auto">
          <Pillar
            icon={<ScanLine className="h-6 w-6" />}
            title="AI Offer Verifier"
            desc="Paste or upload an offer letter to get an instant Trust Score with red-flag breakdown."
          />
          <Pillar
            icon={<Lock className="h-6 w-6" />}
            title="Consent Vault"
            desc="Salary details stay encrypted until a candidate or HR toggles consent to share."
          />
          <Pillar
            icon={<ShieldCheck className="h-6 w-6" />}
            title="Fraud Registry"
            desc="A searchable, evidence-backed blacklist of fake recruiters reported by the community."
          />
        </div>
      </div>
    </section>
  );
}

function StatCard({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <div className="card p-4 text-center">
      <div className="mx-auto h-9 w-9 rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-400 mb-2">
        {icon}
      </div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-slate-500 mt-0.5">{label}</p>
    </div>
  );
}

function Pillar({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="card p-5 transition hover:border-emerald-500/40 hover:-translate-y-0.5">
      <div className="h-11 w-11 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400 mb-3">
        {icon}
      </div>
      <h3 className="font-semibold text-white">{title}</h3>
      <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">{desc}</p>
    </div>
  );
}

function SectionContent({ section }: { section: Section }) {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16">
      {section === 'verifier' && (
        <FeatureHeader
          id="verifier"
          icon={<ScanLine className="h-5 w-5" />}
          eyebrow="Feature 01"
          title="AI Offer Letter Verifier & OCR Scanner"
          desc="Paste offer letter text or simulate uploading a document. The scanner checks for upfront-fee demands, free email domains, no-interview bait, inflated fresher salaries, KYC harvesting and duplicate templates — then returns an instant AI Trust Score."
        />
      )}
      {section === 'vault' && (
        <FeatureHeader
          id="vault"
          icon={<Lock className="h-5 w-5" />}
          eyebrow="Feature 02"
          title="Consent-Based Compensation Vault"
          desc="Verified HR professionals and candidates store salary/CTC details behind a consent toggle. Other users can only reveal the figures when consent is granted."
        />
      )}
      {section === 'registry' && (
        <FeatureHeader
          id="registry"
          icon={<Flag className="h-5 w-5" />}
          eyebrow="Feature 03"
          title="Fraud Reporting & Blacklist Registry"
          desc="A searchable database of blacklisted fake recruiters and companies backed by verified evidence, plus a working form to report new recruitment fraud."
        />
      )}

      <div className="mt-8">
        {section === 'verifier' && <OfferVerifier />}
        {section === 'vault' && <CompensationVault />}
        {section === 'registry' && <FraudRegistry />}
      </div>
    </section>
  );
}

function FeatureHeader({
  id,
  icon,
  eyebrow,
  title,
  desc,
}: {
  id: string;
  icon: React.ReactNode;
  eyebrow: string;
  title: string;
  desc: string;
}) {
  return (
    <div id={id} className="max-w-3xl animate-fade-in-up">
      <div className="flex items-center gap-2 mb-3">
        <span className="h-8 w-8 rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-400">
          {icon}
        </span>
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400/80">{eyebrow}</span>
      </div>
      <h2 className="section-title">{title}</h2>
      <p className="mt-3 text-slate-400 leading-relaxed">{desc}</p>
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-navy-700/50 mt-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="max-w-md">
            <Logo />
            <p className="mt-3 text-sm text-slate-500 leading-relaxed">
              OfferTrust is a transparency layer for recruitment — verifying offers, guarding
              compensation behind consent, and exposing fraudulent recruiters with evidence.
            </p>
          </div>
          <div className="flex flex-col gap-2 text-sm text-slate-500">
            <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-400" /> Evidence-backed verification</span>
            <span className="flex items-center gap-2"><Users className="h-4 w-4 text-emerald-400" /> Community-driven reporting</span>
            <span className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-emerald-400" /> Transparent compensation</span>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-navy-700/40 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-slate-600">© 2026 OfferTrust. Demo build — sample data for illustration only.</p>
          <div className="flex items-center gap-3 text-slate-500">
            <Database className="h-4 w-4" />
            <Github className="h-4 w-4" />
            <Twitter className="h-4 w-4" />
          </div>
        </div>
      </div>
    </footer>
  );
}
