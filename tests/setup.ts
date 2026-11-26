import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

// jsdom lacks these browser APIs, which Recharts, popovers and observers rely on.
class ResizeObserverStub implements ResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
class IntersectionObserverStub implements IntersectionObserver {
  readonly root = null
  readonly rootMargin = ''
  readonly thresholds = []
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return []
  }
}

if (typeof window !== 'undefined') {
  window.ResizeObserver ??= ResizeObserverStub
  window.IntersectionObserver ??= IntersectionObserverStub
  if (!window.matchMedia) {
    window.matchMedia = (query: string): MediaQueryList =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList
  }
  Element.prototype.scrollIntoView ??= function scrollIntoView() {}
  window.scrollTo = (() => {}) as typeof window.scrollTo
  // object URLs are not implemented in jsdom
  URL.createObjectURL ??= () => 'blob:mock'
  URL.revokeObjectURL ??= () => {}
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
