import type { MobilePromo } from '@/lib/data/types'

/** Everything a template fills in; `kind` and `templateId` are added by the wizard. */
export type StickerDefaults = Omit<MobilePromo, 'kind' | 'templateId'>

/** What StickerPreview draws (a MobilePromo without `kind`). */
export type StickerLook = Omit<MobilePromo, 'kind'>

export interface StickerTemplate {
  id: string
  name: string
  defaults: StickerDefaults
}

/** Text limits of the constructor. */
export const STICKER_LIMITS = { headline: 40, text: 80, cta: 18 } as const

/** Image upload: PNG / JPG / WebP up to 1 MB. */
export const STICKER_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const
export const STICKER_IMAGE_MAX_BYTES = 1024 * 1024

/**
 * The four sticker looks of step 2. Copy and colours are starting values: the
 * constructor (step 3) can change every one of them.
 * - Bonus: dark card, red CTA, gift badge (a typical welcome-bonus sticker).
 * - Clean: white card, black CTA.
 * - Gradient: violet → pink gradient, white CTA.
 * - Minimal: one line + CTA (the text line is not shown).
 */
export const STICKER_TEMPLATES: StickerTemplate[] = [
  {
    id: 'bonus',
    name: 'Bonus',
    defaults: {
      headline: 'Welcome bonus 100% + 50 FS',
      text: 'Up to €500 on your first deposit',
      cta: 'Claim',
      imageDataUrl: null,
      bg: '#0F172A',
      fg: '#FFFFFF',
      ctaBg: '#FF1923',
      ctaFg: '#FFFFFF',
      position: 'bottom',
    },
  },
  {
    id: 'clean',
    name: 'Clean',
    defaults: {
      headline: 'Get the app',
      text: 'Live scores, odds and alerts in one place',
      cta: 'Install',
      imageDataUrl: null,
      bg: '#FFFFFF',
      fg: '#0A0A0A',
      ctaBg: '#0A0A0A',
      ctaFg: '#FFFFFF',
      position: 'bottom',
    },
  },
  {
    id: 'gradient',
    name: 'Gradient',
    defaults: {
      headline: 'Weekend tournament',
      text: '$10,000 prize pool. Join in one tap',
      cta: 'Join now',
      imageDataUrl: null,
      bg: '#7C3AED',
      fg: '#FFFFFF',
      ctaBg: '#FFFFFF',
      ctaFg: '#7C3AED',
      position: 'bottom',
    },
  },
  {
    id: 'minimal',
    name: 'Minimal',
    defaults: {
      headline: 'Boosted odds on tonight’s match',
      text: '',
      cta: 'Bet now',
      imageDataUrl: null,
      bg: '#F1F5F9',
      fg: '#0F172A',
      ctaBg: '#0EA5E9',
      ctaFg: '#FFFFFF',
      position: 'bottom',
    },
  },
]

export function findTemplate(id: string | null | undefined): StickerTemplate | undefined {
  return STICKER_TEMPLATES.find((t) => t.id === id)
}

// ---------- colour helpers (gradient template) ----------

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1]
  const n = parseInt(h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase()
}

/** Rotates the hue of a hex colour (used for the second stop of the Gradient template). */
export function shiftHue(hex: string, degrees: number): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return hex
  const [r, g, b] = rgb.map((v) => v / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  let h = 0
  let s = 0
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1))
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
  }
  h = (((h + degrees) % 360) + 360) % 360
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  const [r1, g1, b1] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  return rgbToHex((r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255)
}

/** Background of a sticker: a violet → pink style gradient for the Gradient template, else the flat colour. */
export function stickerBackground(look: Pick<StickerLook, 'templateId' | 'bg'>): string {
  if (look.templateId === 'gradient') return `linear-gradient(120deg, ${look.bg} 0%, ${shiftHue(look.bg, 68)} 100%)`
  return look.bg
}
