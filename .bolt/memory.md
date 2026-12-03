# Project memory

## Product intent & audience

- OfferTrust — AI-powered tool that detects fake job offer letters ("AI Fake Job Offer Letter Detector").
- Built and branded by Shivani Chaurasiya; personal portfolio-adjacent project.
- Owner actively pursues Google search visibility: title, meta description, canonical, social tags consistently include "OfferTrust by Shivani Chaurasiya - AI Fake Job Offer Letter Detector".

## Brand personality & voice

- Trustworthy, professional, personal-brand-forward; credit lines use warm accent styling (emerald for name, rose for ❤️).

## Visual design & UX direction

- Dark theme; emerald as primary accent, rose for emphasis/hearts.
- Footer pattern: centered credit line above copyright, prominent but not disruptive.
- Three core features per existing page structure; preserve existing design/features when making changes.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, lucide-react icons, `@/` path alias (see `.bolt/prompt`).
- SEO handled via index.html: title, meta description, author, keywords, canonical, Open Graph + Twitter cards — all keyword-consistent with the brand phrase.
- Google site verification meta tag (latest value `8OFsCkveXxcG6W1nhNhTUfdgXqPsWQUbJ3Xs6H-fMiU`, replaced earlier token) lives in index.html head; owner is setting up Google Search Console.
- Clean up unused imports when removing UI elements to keep builds passing.

## Open questions & assumptions

- Production domain unconfirmed; canonical link may need updating when known.
- Search Console verification pending (site must be reachable at the declared domain for verification to succeed).
- Possible follow-up SEO work (sitemap, robots.txt, structured data) once Search Console is active — not yet requested.