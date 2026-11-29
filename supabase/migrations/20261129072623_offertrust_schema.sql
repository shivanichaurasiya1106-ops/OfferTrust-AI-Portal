/*
# OfferTrust schema: blacklist registry, fraud reports, compensation vault

1. New Tables
- `blacklisted_entities`: verified fake-recruiter / fake-company registry.
  Columns: id, entity_type (recruiter|company|domain), name, identifier
  (email/phone/domain), evidence_count, severity (low|medium|high|critical),
  status (verified|under_review|disputed), reported_count, country, industry,
  summary, evidence_links (jsonb), reported_at, created_at.
- `fraud_reports`: user-submitted recruitment fraud reports.
  Columns: id, reporter_name, reporter_email, entity_name, entity_contact,
  entity_type, fraud_type, description, evidence_links (jsonb), status,
  created_at.
- `compensation_records`: consent-based salary/CTC verification vault.
  Columns: id, role_title, company_name, candidate_alias, ctc_amount,
  currency, components (jsonb), employment_type, location, verified_by,
  verification_status (pending|verified|disputed), consent_shared (bool),
  created_at.

2. Security
- RLS enabled on all three tables.
- No auth: grants + policies target `anon, authenticated` (public demo data).
- CRUD fully open since the app is intentionally shared/public with sample data.

3. Important Notes
- This is a single-tenant demo app with no sign-in. All data is intentionally
  public so anyone opening the link can test features immediately.
- Seed rows include realistic fake-recruiter blacklist entries, sample fraud
  reports, and demo compensation records so the UI is populated on first load.
*/

CREATE TABLE IF NOT EXISTS blacklisted_entities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL CHECK (entity_type IN ('recruiter','company','domain')),
  name text NOT NULL,
  identifier text,
  evidence_count integer NOT NULL DEFAULT 0,
  severity text NOT NULL DEFAULT 'medium' CHECK (severity IN ('low','medium','high','critical')),
  status text NOT NULL DEFAULT 'verified' CHECK (status IN ('verified','under_review','disputed')),
  reported_count integer NOT NULL DEFAULT 0,
  country text,
  industry text,
  summary text,
  evidence_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  reported_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE blacklisted_entities ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON blacklisted_entities TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_blacklist" ON blacklisted_entities;
CREATE POLICY "anon_select_blacklist" ON blacklisted_entities FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_blacklist" ON blacklisted_entities;
CREATE POLICY "anon_insert_blacklist" ON blacklisted_entities FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_blacklist" ON blacklisted_entities;
CREATE POLICY "anon_update_blacklist" ON blacklisted_entities FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_blacklist" ON blacklisted_entities;
CREATE POLICY "anon_delete_blacklist" ON blacklisted_entities FOR DELETE
TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS fraud_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_name text NOT NULL,
  reporter_email text NOT NULL,
  entity_name text NOT NULL,
  entity_contact text,
  entity_type text NOT NULL DEFAULT 'recruiter' CHECK (entity_type IN ('recruiter','company','domain')),
  fraud_type text NOT NULL DEFAULT 'fake_offer',
  description text NOT NULL,
  evidence_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','under_review','verified','rejected')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE fraud_reports ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON fraud_reports TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_fraud_reports" ON fraud_reports;
CREATE POLICY "anon_select_fraud_reports" ON fraud_reports FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_fraud_reports" ON fraud_reports;
CREATE POLICY "anon_insert_fraud_reports" ON fraud_reports FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_fraud_reports" ON fraud_reports;
CREATE POLICY "anon_update_fraud_reports" ON fraud_reports FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_fraud_reports" ON fraud_reports;
CREATE POLICY "anon_delete_fraud_reports" ON fraud_reports FOR DELETE
TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS compensation_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_title text NOT NULL,
  company_name text NOT NULL,
  candidate_alias text NOT NULL,
  ctc_amount numeric NOT NULL,
  currency text NOT NULL DEFAULT 'INR',
  components jsonb NOT NULL DEFAULT '{}'::jsonb,
  employment_type text NOT NULL DEFAULT 'full-time',
  location text,
  verified_by text,
  verification_status text NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending','verified','disputed')),
  consent_shared boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE compensation_records ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON compensation_records TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_compensation" ON compensation_records;
CREATE POLICY "anon_select_compensation" ON compensation_records FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_compensation" ON compensation_records;
CREATE POLICY "anon_insert_compensation" ON compensation_records FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_compensation" ON compensation_records;
CREATE POLICY "anon_update_compensation" ON compensation_records FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_compensation" ON compensation_records;
CREATE POLICY "anon_delete_compensation" ON compensation_records FOR DELETE
TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_blacklist_name_lower ON blacklisted_entities (lower(name));
CREATE INDEX IF NOT EXISTS idx_blacklist_identifier ON blacklisted_entities (identifier);
CREATE INDEX IF NOT EXISTS idx_fraud_reports_entity ON fraud_reports (lower(entity_name));
CREATE INDEX IF NOT EXISTS idx_compensation_company ON compensation_records (lower(company_name));

-- Seed: blacklisted entities
INSERT INTO blacklisted_entities (entity_type, name, identifier, evidence_count, severity, status, reported_count, country, industry, summary, evidence_links, reported_at) VALUES
('recruiter', 'Rohit Sharma (Fake Recruiter)', 'rohit.hr@quickhire-now.com', 4, 'critical', 'verified', 17, 'India', 'IT / BPO', 'Impersonates recruiters from Wipro and TCS. Demands Rs. 2,500 registration fee and shares fake offer letters with generic logos.', '["Screenshot of WhatsApp demand for registration fee","Fake offer letter PDF with mismatched domain","LinkedIn profile impersonating a real Wipro HR manager","Bank UPI screenshot of payment request"]'::jsonb, now() - interval '21 days'),
('company', 'Quantum Solutions BPO', 'careers@quantum-solutions-bpo.in', 3, 'high', 'verified', 9, 'India', 'BPO / KPO', 'Posts mass-hiring ads offering 12 LPA for entry-level roles. No registered office address. Collects document copies and fees before any interview.', '["Fake offer letter with no CIN","Glassdoor reviews citing fee fraud","ROC search: no such registered company"]'::jsonb, now() - interval '14 days'),
('domain', 'globaltech-recruitments.net', 'careers@globaltech-recruitments.net', 2, 'high', 'verified', 12, 'Multi-country', 'IT', 'Domain mimics global tech recruiters. Sends offer letters asking candidates to pay a refundable security deposit before onboarding.', '["WHOIS: domain registered 3 months ago","Offer letter requesting Rs. 15,000 security deposit","Email header spoofing a UK company"]'::jsonb, now() - interval '9 days'),
('recruiter', 'Priya Menon (Fake Recruiter)', 'priya.talent@infotech-jobs.co', 2, 'medium', 'under_review', 5, 'India', 'IT', 'Claims to represent Infosys. Offers remote roles at inflated salaries. Asks for Aadhaar and PAN upfront before any interview round.', '["Email impersonating Infosys HR","Request for KYC documents pre-interview","No presence on Infosys official careers page"]'::jsonb, now() - interval '5 days'),
('company', 'SkyHigh Consultancy Services', 'hr@skyhighconsultancy.com', 5, 'critical', 'verified', 23, 'India', 'Consulting', 'Charges Rs. 5,000 as a background verification fee and never schedules any interview. Uses names of real MNCs in job postings.', '["Multiple fee receipts from victims","Fake offer letters using Accenture branding","Complaints on consumer forum (5 cases)"]'::jsonb, now() - interval '30 days')
ON CONFLICT DO NOTHING;

-- Seed: fraud reports
INSERT INTO fraud_reports (reporter_name, reporter_email, entity_name, entity_contact, entity_type, fraud_type, description, evidence_links, status, created_at) VALUES
('Ananya Verma', 'ananya.v@example.com', 'Rohit Sharma (Fake Recruiter)', '+91-98XXXXXX21', 'recruiter', 'registration_fee', 'Received a WhatsApp message offering a Wipro role. After a fake telephonic round, I was asked to pay Rs. 2,500 as a registration fee. I refused and the number was blocked.', '["WhatsApp screenshot of fee demand"]'::jsonb, 'verified', now() - interval '20 days'),
('Karan Mehta', 'karan.m@example.com', 'SkyHigh Consultancy Services', 'hr@skyhighconsultancy.com', 'company', 'fake_offer', 'Got an offer letter on Accenture letterhead routed through this consultancy. They asked for Rs. 5,000 for background verification before joining.', '["Fake Accenture offer letter PDF","Payment receipt to SkyHigh"]'::jsonb, 'verified', now() - interval '28 days'),
('Sneha Reddy', 'sneha.r@example.com', 'globaltech-recruitments.net', 'careers@globaltech-recruitments.net', 'domain', 'security_deposit', 'Email offered a 22 LPA remote developer role. They asked for a Rs. 15,000 refundable security deposit before sending the final offer.', '["Email with deposit request"]'::jsonb, 'under_review', now() - interval '8 days')
ON CONFLICT DO NOTHING;

-- Seed: compensation records
INSERT INTO compensation_records (role_title, company_name, candidate_alias, ctc_amount, currency, components, employment_type, location, verified_by, verification_status, consent_shared, created_at) VALUES
('Frontend Developer (L3)', 'Zoho Corporation', 'Candidate #A417', 1250000, 'INR', '{"base": 950000, "bonus": 150000, "stocks": 150000}'::jsonb, 'full-time', 'Chennai, India', 'Verified HR – Zoho People Ops', 'verified', true, now() - interval '12 days'),
('Backend Engineer (L4)', 'Swiggy', 'Candidate #B209', 2800000, 'INR', '{"base": 2100000, "bonus": 300000, "stocks": 400000}'::jsonb, 'full-time', 'Bengaluru, India', 'Verified HR – Swiggy Talent', 'verified', true, now() - interval '7 days'),
('Data Analyst', 'Flipkart', 'Candidate #C512', 1600000, 'INR', '{"base": 1300000, "bonus": 200000, "stocks": 100000}'::jsonb, 'full-time', 'Bengaluru, India', 'Verified HR – Flipkart HRBP', 'pending', true, now() - interval '3 days'),
('Customer Support Lead', 'Quantum Solutions BPO', 'Candidate #D088', 480000, 'INR', '{"base": 480000, "bonus": 0, "stocks": 0}'::jsonb, 'full-time', 'Remote', null, 'disputed', false, now() - interval '18 days'),
('SDE-II', 'Atlassian', 'Candidate #E731', 4500000, 'INR', '{"base": 3200000, "bonus": 500000, "stocks": 800000}'::jsonb, 'full-time', 'Bengaluru, India', 'Verified HR – Atlassian APAC', 'verified', true, now() - interval '5 days')
ON CONFLICT DO NOTHING;
