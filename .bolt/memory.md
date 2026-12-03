# Project memory

## Product intent & audience

- OfferTrust — AI-powered tool that detects fake job offer letters and verifies recruiter authenticity; positioned as a "Fake Offer Letter & Recruitment Verification Portal."
- Built and branded by Shivani Chaurasiya; personal portfolio-adjacent project.
- Owner actively pursues Google search visibility; SEO tags, social cards, and branding are kept keyword-consistent across index.html.

## Brand personality & voice

- Trustworthy, professional, scam-protection-focused messaging; personal-brand-forward with warm accent styling (emerald for name, rose for ❤️).

## Visual design & UX direction

- Dark theme; emerald as primary accent, rose for emphasis/hearts.
- Footer pattern: centered credit line above copyright, prominent but not disruptive.
- Three core features per existing page structure; preserve existing design/features when making changes.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, lucide-react icons, `@/` path alias (see `.bolt/prompt`).
- SEO handled via index.html: title, meta description, keywords, author, canonical, Open Graph + Twitter cards — all kept in sync when wording changes.
- Current SEO wording (owner-specified, 2024 update): Title "OfferTrust - Fake Offer Letter & Recruitment Verification Portal"; description emphasizes instant verification, recruiter authenticity, scam protection; keywords include "OfferTrust, Offer Trust, offer letter verification, fake job offer check, recruitment scam detector, verify offer letter". This superseded the earlier "OfferTrust by Shivani Chaurasiya - AI Fake Job Offer Letter Detector" phrasing.
- Google site verification meta tag must remain intact in index.html head (owner is setting up Google Search Console); treat it as protected on any index.html edit.
- Clean up unused imports when removing UI elements to keep builds passing.

## Open questions & assumptions

- Production domain unconfirmed; canonical link may need updating when known.
- Search Console verification pending (site must be reachable at the declared domain for verification to succeed).
- Possible follow-up SEO work (sitemap, robots.txt, structured data) once Search Console is active — not yet requested.