/* eslint-disable no-control-regex */
/**
 * Security utilities for OfferTrust.
 *
 * - sanitizeText: strips HTML tags, neutralizes common XSS vectors, truncates.
 * - validateEmail: RFC-ish email check.
 * - generateCsrfToken / verifyCsrfToken: per-session token simulation.
 * - sha256: async SHA-256 fingerprint (Web Crypto).
 * - RateLimiter: client-side token-bucket limiter with alert callbacks.
 */

const MAX_TEXT = 12000;
const MAX_NAME = 200;
const MAX_DESC = 4000;

/**
 * Strip HTML tags, neutralise dangerous protocol handlers, remove control
 * characters and truncate to `max` characters. Returns an empty string for
 * non-string input.
 */
export function sanitizeText(raw: string, max = MAX_TEXT): string {
  if (typeof raw !== 'string') return '';
  let s = raw.slice(0, max);
  // Remove HTML tags entirely
  s = s.replace(/<\/?[^>]+(>|$)/g, '');
  // Neutralize dangerous protocol handlers anywhere in text
  s = s.replace(/javascript:/gi, 'javascriptblocked:');
  s = s.replace(/data:text\/html/gi, 'data:textblocked');
  s = s.replace(/vbscript:/gi, 'vbscriptblocked:');
  // Collapse null bytes and control chars
  s = s.replace(/[\u0000-\u001F\u007F]/g, ' ');
  return s.trim();
}

/** Sanitise a short name/title field (max 200 chars). */
export function sanitizeName(raw: string): string {
  return sanitizeText(raw, MAX_NAME);
}

/** Sanitise a longer description field (max 4,000 chars). */
export function sanitizeDescription(raw: string): string {
  return sanitizeText(raw, MAX_DESC);
}

const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

/**
 * Validate an email address against an RFC-ish pattern. Returns false for
 * addresses longer than 254 characters.
 */
export function validateEmail(email: string): boolean {
  if (!email || email.length > 254) return false;
  return EMAIL_RE.test(email);
}

// ---- CSRF token simulation (per session, in-memory) ----
let _csrfToken: string | null = null;

/** Generate and store a new per-session CSRF token (32 random bytes hex). */
export function generateCsrfToken(): string {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  _csrfToken = Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  return _csrfToken;
}

/** Return the current session CSRF token, generating one if needed. */
export function getCsrfToken(): string {
  if (!_csrfToken) generateCsrfToken();
  return _csrfToken!;
}

/**
 * Verify a submitted CSRF token against the session token using a
 * constant-time comparison to prevent timing attacks.
 */
export function verifyCsrfToken(token: string | null | undefined): boolean {
  if (!token || !_csrfToken) return false;
  if (token.length !== _csrfToken.length) return false;
  // Constant-time comparison to avoid timing attacks
  let diff = 0;
  for (let i = 0; i < token.length; i++) {
    diff |= token.charCodeAt(i) ^ _csrfToken.charCodeAt(i);
  }
  return diff === 0;
}

// ---- SHA-256 hashing (Web Crypto) ----
/**
 * Compute the SHA-256 fingerprint of `text` using the Web Crypto API and
 * return it as a 64-character lowercase hex string.
 */
export async function sha256(text: string): Promise<string> {
  const enc = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

// ---- Rate limiter (token bucket, per action key) ----
type Bucket = { tokens: number; lastRefill: number };

export type RateLimitResult = { allowed: boolean; retryAfterSec: number; remaining: number };

/**
 * Client-side token-bucket rate limiter. Each `key` gets an independent
 * bucket that refills over time; `check()` returns whether the action is
 * allowed and how long to wait if not.
 */
export class RateLimiter {
  private buckets = new Map<string, Bucket>();
  constructor(
    private capacity: number = 3,
    private refillPerSec: number = 0.02,
    private windowMs: number = 60_000,
  ) {}

  check(key: string): RateLimitResult {
    const now = Date.now();
    let b = this.buckets.get(key);
    if (!b) {
      b = { tokens: this.capacity, lastRefill: now };
      this.buckets.set(key, b);
    }
    const elapsed = now - b.lastRefill;
    b.tokens = Math.min(this.capacity, b.tokens + (elapsed / 1000) * this.refillPerSec);
    b.lastRefill = now;
    if (b.tokens >= 1) {
      b.tokens -= 1;
      return { allowed: true, retryAfterSec: 0, remaining: Math.floor(b.tokens) };
    }
    const retryAfterSec = Math.ceil((1 - b.tokens) / this.refillPerSec);
    return { allowed: false, retryAfterSec, remaining: 0 };
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }
}

export const formLimiter = new RateLimiter(3, 0.05, 60_000);
export const scanLimiter = new RateLimiter(8, 0.1, 60_000);
