import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: false },
});

export type BlacklistedEntity = {
  id: string;
  entity_type: 'recruiter' | 'company' | 'domain';
  name: string;
  identifier: string | null;
  evidence_count: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'verified' | 'under_review' | 'disputed';
  reported_count: number;
  country: string | null;
  industry: string | null;
  summary: string | null;
  evidence_links: string[];
  reported_at: string;
  created_at: string;
};

export type FraudReport = {
  id: string;
  reporter_name: string;
  reporter_email: string;
  entity_name: string;
  entity_contact: string | null;
  entity_type: 'recruiter' | 'company' | 'domain';
  fraud_type: string;
  description: string;
  evidence_links: string[];
  status: 'submitted' | 'under_review' | 'verified' | 'rejected';
  created_at: string;
};

export type CompensationRecord = {
  id: string;
  role_title: string;
  company_name: string;
  candidate_alias: string;
  ctc_amount: number;
  currency: string;
  components: { base?: number; bonus?: number; stocks?: number };
  employment_type: string;
  location: string | null;
  verified_by: string | null;
  verification_status: 'pending' | 'verified' | 'disputed';
  consent_shared: boolean;
  created_at: string;
};
