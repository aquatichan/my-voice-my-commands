import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// The demo shortens its staged delays when reduced motion is requested. Tests
// run in that mode so interaction tests stay fast and deterministic.
function installMatchMedia(reducedMotion: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: reducedMotion && query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }),
  });
}

installMatchMedia(true);

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  installMatchMedia(true);
});

// jsdom does not implement scrolling.
Object.defineProperty(window, 'scrollTo', {
  writable: true,
  value: vi.fn(),
});
