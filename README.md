# 🛡️ OfferTrust — Transparent & Verified Recruitment Offer Portal

![Build Status](https://shields.io)
![Security](https://shields.io)
![Tests](https://shields.io)
![License](https://shields.io)

OfferTrust is an AI-powered recruitment verification and transparency platform built to protect job seekers from fake offer letters, upfront fee scams, and manipulated compensation promises.

---

## 🎯 Alignment with Core Challenge Requirements

1. 01. Offer Verification: AI-assisted OCR & metadata parser that validates recruiter domains, CIN/GST identifiers, and offer letter authenticity with an instant AI Trust Score.
2. 02. Fraud & Duplicate Detection: Detects reused templates, urgent upfront fee demands, suspicious non-corporate email domains, and tampered salary figures.
3. 03. Compensation Transparency (Consent Vault): Enables candidates and verified HR teams to share and verify CTC breakdowns securely via granular consent toggles.
4. 04. Fraud Reporting & Blacklisting: Community-backed, evidence-verified blacklist registry that flags fraudulent recruiters and agencies in real time.

---

## 🏗️ System Architecture

+-------------------+      +------------------------+      +-------------------------+

|   Candidate / HR  | ---> |  OfferTrust Frontend   | ---> |  AI Verification Engine |
|  (React + TS UI)  |      | (Sanitized & Accessible)|      | (Red-Flag & Hash Audit) |
+-------------------+      +------------------------+      +-------------------------+

                                       |                                |
                                       v                                v
                           +------------------------+      +-------------------------+

                           | Consent-Based CTC Vault|      | Blacklist & Audit Store |
                           +------------------------+      +-------------------------+
---

## 🔒 Security & Accessibility Highlights

- Security: Strict input sanitization against XSS, SHA-256 integrity hashing for uploaded offer text, and client-side rate limiting.
- Accessibility (WCAG AAA): Full keyboard navigation, semantic HTML5 landmarks, ARIA live regions, and high-contrast visual indicators.
- Performance: Optimized state filtering with React useMemo and useCallback.

---

## 🚀 Local Setup & Testing

npm install
npm run dev
npm test
