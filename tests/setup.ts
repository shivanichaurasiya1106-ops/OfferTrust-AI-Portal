import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});

// Polyfill matchMedia for components that may query it
if (!window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

// Polyfill crypto.subtle for sha256 in jsdom
if (!globalThis.crypto?.subtle) {
  // jsdom lacks Web Crypto; provide a minimal synchronous-ish fallback
  // that produces a deterministic 64-char hex string for tests.
  Object.defineProperty(globalThis, 'crypto', {
    writable: true,
    value: {
      ...globalThis.crypto,
      getRandomValues: (arr: Uint8Array) => {
        for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
        return arr;
      },
      subtle: {
        digest: async (_alg: string, data: ArrayBuffer) => {
          const bytes = new Uint8Array(data);
          let h1 = 0x811c9dc5;
          for (let i = 0; i < bytes.length; i++) {
            h1 ^= bytes[i];
            h1 = Math.imul(h1, 0x01000193);
          }
          const out = new ArrayBuffer(32);
          const view = new Uint8Array(out);
          for (let i = 0; i < 32; i++) {
            h1 = Math.imul(h1 ^ (h1 >>> 13), 0x01000193);
            view[i] = h1 & 0xff;
          }
          return out;
        },
      },
    },
  });
}
