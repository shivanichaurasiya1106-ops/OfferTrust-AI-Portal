# Security Policy

## Implemented Security Controls

- XSS & Injection Prevention: All user inputs, offer letter text, and fraud reports are sanitized before rendering or storage.
- Cryptographic Integrity: Offer letter text is hashed using SHA-256 to detect tampering and duplicate templates.
- Schema Validation: Strict runtime schema validation prevents malformed payloads.
- Client-Side Rate Limiting: Protects verification and reporting endpoints from automated abuse.
