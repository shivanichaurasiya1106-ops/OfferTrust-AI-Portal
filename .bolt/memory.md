# Project memory

## Product intent & audience

- OfferTrust — AI-powered tool that detects fake job offer letters ("AI Fake Job Offer Letter Detector").
- Built and branded by Shivani Chaurasiya; personal portfolio-adjacent project.
- Owner cares about Google search visibility: title, meta description, canonical, and social tags should consistently include "OfferTrust by Shivani Chaurasiya - AI Fake Job Offer Letter Detector".

## Brand personality & voice

- Trustworthy, professional, personal-brand-forward; credit lines use warm accent styling (emerald for name, rose for ❤️).

## Visual design & UX direction

- Dark theme; emerald appears to be the primary accent color, rose for emphasis/hearts.
- Footer pattern: centered credit line above existing copyright, prominent but not disruptive.
- App has three core features (per existing page structure); preserve existing design/features when making changes.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, lucide-react icons, `@/` path alias (see `.bolt/prompt`).
- SEO handled via index.html: title, meta description, author, keywords, canonical, Open Graph + Twitter cards — all keyword-consistent with the brand phrase.
- Clean up unused imports when removing UI elements to keep builds passing.

## Open questions & assumptions

- No deployment/Hosting domain confirmed; canonical link may need updating when a production URL is known.
- Whether more SEO work (sitemap, robots.txt, structured data) is wanted later is unknown.