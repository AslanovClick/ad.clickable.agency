/**
 * Whole days the balance lasts at the given average daily spend:
 * `null` when nothing is being spent, otherwise `Math.floor(balance / avgDailySpend)`.
 */
export function runwayDays(balance: number, avgDailySpend: number): number | null {
  if (!(avgDailySpend > 0) || !Number.isFinite(avgDailySpend)) return null
  return Math.floor(balance / avgDailySpend)
}
