import { useState } from 'react';

/**
 * Deterministic heuristic "AI" scanner that detects common fake-offer red flags.
 *
 * Not a real ML model — it pattern-matches signals real fraud offers exhibit.
 * The scanner is fully synchronous and side-effect free so it is trivially
 * unit-testable.
 */

/**
 * A single red-flag signal detected in an offer letter.
 */
type Flag = {
  id: string;
  label: string;
  weight: number; // points deducted from base 100
  detail: string;
};

const RED_FLAGS: { test: RegExp; flag: Omit<Flag, 'id'> }[] = [
  {
    test: /registration\s*fee|processing\s*fee|security\s*deposit|refundable\s*deposit|training\s*fee/i,
    flag: { label: 'Upfront payment requested', weight: 35, detail: 'Legitimate employers never ask for registration, processing, or security deposits before joining.' },
  },
  {
    test: /gmail\.com|yahoo\.com|outlook\.com|hotmail\.com|rediffmail\.com/i,
    flag: { label: 'Free public email domain', weight: 18, detail: 'Genuine offer letters come from a company domain (e.g. @company.com), not free email providers.' },
  },
  {
    test: /whatsapp|telegram|signal/i,
    flag: { label: 'Messaging-app based hiring', weight: 14, detail: 'Offers routed only through WhatsApp/Telegram with no official email trail are a common scam channel.' },
  },
  {
    test: /work\s*from\s*home|remote.*no\s*interview|no\s*interview\s*required|immediate\s*joining\s*no\s*interview/i,
    flag: { label: 'No-interview / instant hiring', weight: 12, detail: 'Real roles involve interviews. "No interview required, immediate joining" is a bait signal.' },
  },
  {
    test: /pay\s*slip|bank\s*details|adhaar|aadhaar|pan\s*card|kyc/i,
    flag: { label: 'Sensitive documents demanded early', weight: 16, detail: 'Asking for Aadhaar/PAN/bank details before an interview or signed offer is a red flag.' },
  },
  {
    test: /lpa|per\s*annum|annual\s*ctc/i,
    flag: { label: null as unknown as string, weight: 0, detail: '' },
  },
];

const INFLATED_SALARY = /(\d{2,3})\s*lpa|(\d{1,3}(?:,\d{3})+)\s*per\s*annum|ctc[:\s]+(\d{1,3}(?:,\d{3})+)/i;

const POSITIVE_SIGNALS: RegExp[] = [
  /offer\s*letter|date\s*of\s*joining|reporting\s*time|employee\s*id|appointment\s*letter/i,
  /terms\s*and\s*conditions|probation|notice\s*period|gross|basic\s*salary/i,
  /company\s*name|registered\s*office|cin|gst/i,
];

/**
 * The complete output of an offer-letter scan.
 */
export type ScanResult = {
  /** 0–100 trust score (higher = more trustworthy). */
  trustScore: number;
  /** Bucketed verdict derived from the trust score. */
  verdict: 'safe' | 'caution' | 'danger';
  /** Red flags detected, each with a weight deducted from the score. */
  flags: Flag[];
  /** Positive legitimacy signals found in the text. */
  positives: string[];
  /** True when the text is short + generic — possible duplicate template. */
  duplicateHint: boolean;
  /** Human-readable summary of the verdict. */
  summary: string;
};

/**
 * Analyse an offer-letter string and return a trust score with red-flag and
 * positive-signal breakdowns.
 *
 * @param text - The raw offer-letter text pasted or uploaded by the user.
 * @returns A {@link ScanResult} with score, verdict, flags and summary.
 */
export function analyzeOfferLetter(text: string): ScanResult {
  const lower = text.toLowerCase();
  const flags: Flag[] = [];
  let idc = 0;

  RED_FLAGS.forEach(({ test, flag }) => {
    if (flag.weight > 0 && test.test(lower)) {
      flags.push({ ...flag, id: `flag-${idc++}` });
    }
  });

  // Inflated salary for entry-level framing
  const salaryMatch = text.match(INFLATED_SALARY);
  if (salaryMatch) {
    const num = parseInt((salaryMatch[1] || salaryMatch[2] || salaryMatch[3] || '0').replace(/,/g, ''), 10);
    const lpa = salaryMatch[1] ? num : Math.round(num / 100000);
    if (lpa >= 18 && /fresher|entry\s*level|graduate|no\s*experience/i.test(lower)) {
      flags.push({
        id: `flag-${idc++}`,
        label: 'Unrealistically high salary for a fresher role',
        weight: 15,
        detail: `Offer cites ~${lpa} LPA for a fresher/entry-level position. This is well above market norms and a common lure.`,
      });
    }
  }

  // Generic / no company name
  if (!/dear\s+[A-Z][a-z]+|company|pvt\.?\s*ltd|private\s*limited|technologies|solutions|labs/i.test(text)) {
    flags.push({
      id: `flag-${idc++}`,
      label: 'No verifiable company identity',
      weight: 10,
      detail: 'The letter lacks a clear, registered company name or formal addressee.',
    });
  }

  // Duplicate / template detection: very short + generic
  const duplicateHint = text.trim().length < 220 && /congratulations|selected|offer/i.test(lower);

  const positives = POSITIVE_SIGNALS.filter((re) => re.test(lower)).map((re) => {
    if (re.source.includes('offer|date')) return 'Contains structured offer-letter language (joining date, employee ID)';
    if (re.source.includes('terms')) return 'Includes formal terms (probation, notice period, salary structure)';
    return 'References registered company details (name, office, CIN/GST)';
  });

  const deduction = flags.reduce((s, f) => s + f.weight, 0);
  const positiveBonus = positives.length * 4;
  const dupPenalty = duplicateHint ? 10 : 0;
  const trustScore = Math.max(5, Math.min(100, 100 - deduction + positiveBonus - dupPenalty));

  let verdict: ScanResult['verdict'] = 'safe';
  if (trustScore < 45) verdict = 'danger';
  else if (trustScore < 75) verdict = 'caution';

  const summary =
    verdict === 'danger'
      ? 'High probability of a fraudulent offer. Do not share documents or make any payment.'
      : verdict === 'caution'
        ? 'Several red flags detected. Verify the recruiter and company through official channels before proceeding.'
        : 'This offer looks structurally legitimate, but always cross-check the recruiter identity and company domain.';

  return { trustScore, verdict, flags, positives, duplicateHint, summary };
}

/**
 * Three ready-to-use sample offers covering a scam, a legitimate letter, and
 * an inflated-salary fresher bait — used by the verifier UI for instant testing.
 */
export const SAMPLE_OFFERS: { label: string; text: string }[] = [
  {
    label: 'Suspicious offer (fee + WhatsApp)',
    text: `Dear Candidate,
Congratulations! You have been selected for the role of Software Developer at Wipro Technologies.
Your CTC is 22 LPA. This is a work-from-home, no-interview-required position with immediate joining.
Please pay a refundable registration fee of Rs. 2,500 and share your Aadhaar and PAN card.
Contact HR Rohit on WhatsApp +91-98XXXXXX21 for the offer letter.
Regards, Wipro HR (rohit.hr@quickhire-now.com)`,
  },
  {
    label: 'Legitimate-looking offer',
    text: `Offer Letter
Date of Joining: 12 December 2026
Employee ID: EMP-4471
Reporting Time: 9:30 AM IST

Dear Ananya Verma,
We are pleased to offer you the position of Frontend Developer (L3) at Zoho Corporation Pvt Ltd, registered office: Estancia IT Park, Chennai.
Your CTC is Rs. 12,50,000 per annum. Basic salary: Rs. 9,50,000. Annual bonus: Rs. 1,50,000.
You will be on probation for 6 months with a 60-day notice period.
Terms and conditions are attached. Please sign and return this appointment letter.
For Zoho Corporation, People Operations Team.`,
  },
  {
    label: 'Inflated salary fresher bait',
    text: `Dear Fresher,
Congratulations! Selected for Graduate Engineer Trainee at Global Tech Recruitments.
CTC: 32 LPA. Remote role, no interview required.
Pay a security deposit of Rs. 15,000 (refundable after onboarding).
Share bank details and KYC documents to careers@globaltech-recruitments.net`,
  },
];

/**
 * Local toast hook (kept for backwards compatibility; the app uses the global
 * ToastHost + imperative `toast()` helper instead).
 */
export function useToast() {
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null);
  const show = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };
  return { toast, show };
}
