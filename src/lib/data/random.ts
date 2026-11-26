/** Seed shared by the seed state and the fact generator (re-exported from seed.ts). */
export const SEED = 20261126

/** Deterministic PRNG, returns floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Float in [min, max). */
export function randFloat(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min)
}

/** Integer in [min, max], both inclusive. */
export function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1))
}

/** Rounds to cents. */
export function round2(n: number): number {
  return Math.round(n * 100) / 100
}
