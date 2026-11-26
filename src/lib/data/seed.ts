import { format, subDays } from 'date-fns'
import { SEED as RANDOM_SEED, round2 } from './random'
import { aggregate, generateFacts, totals } from './stats'
import type {
  AdBlock,
  AdBlockStatus,
  BrandLogoPromo,
  Campaign,
  CampaignStatus,
  DemoState,
  I18nText,
  DeviceType,
  FormatKey,
  Limits,
  Message,
  MobilePromo,
  Payment,
  Promo,
  Schedule,
  Targeting,
  VideoPromo,
  WorkType,
} from './types'

export const SEED = RANDOM_SEED

/*
 * Id convention: seed entities use small ids (campaigns 1-7, ad blocks 1-20,
 * messages 1-9, payments 1-8; each entity type has its own id space).
 * `nextId` starts at 1000, so every entity created later in the demo gets an
 * id >= 1000. "Seed entity" is therefore equivalent to `id < 1000`.
 */
export const FIRST_USER_ID = 1000

const TARGET_BALANCE = 4800

const NO_LIMITS: Limits = {
  dailyClicks: 0,
  totalClicks: 0,
  dailyShows: 0,
  totalShows: 0,
  dailyMoney: 0,
  totalMoney: 0,
}

function limits(over: Partial<Limits> = {}): Limits {
  return { ...NO_LIMITS, ...over }
}

function iso(today: Date, daysAgo: number): string {
  return subDays(today, daysAgo).toISOString()
}

// ---------- schedules ----------

function allDayGrid(): boolean[][] {
  return Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => true))
}

/** Mon-Fri 08:00-22:59 and weekends 10:00-23:59. */
function businessHoursGrid(): boolean[][] {
  return Array.from({ length: 7 }, (_, day) =>
    Array.from({ length: 24 }, (_, hour) => (day < 5 ? hour >= 8 && hour < 23 : hour >= 10)),
  )
}

function schedule(kind: 'always' | 'business', over: Partial<Schedule> = {}): Schedule {
  return {
    grid: kind === 'always' ? allDayGrid() : businessHoursGrid(),
    useUserTimeZone: false,
    startAt: null,
    finishAt: null,
    ...over,
  }
}

// ---------- campaigns ----------

interface CampaignSpec {
  title: string
  daysAgo: number
  status: CampaignStatus
  pauseReason?: Campaign['pauseReason']
  limits: Limits
}

const CAMPAIGN_SPECS: CampaignSpec[] = [
  { title: 'Casino Welcome — DE', daysAgo: 120, status: 'ACTIVE', limits: limits({ dailyMoney: 500 }) },
  { title: 'Sportsbook Euro — PL', daysAgo: 100, status: 'ACTIVE', limits: limits({ dailyMoney: 1200, totalMoney: 100000 }) },
  { title: 'Crypto Casino — LATAM', daysAgo: 85, status: 'ACTIVE', limits: limits() },
  {
    title: 'Poker Rakeback — UA',
    daysAgo: 70,
    status: 'PAUSE',
    pauseReason: 'DAILY_LIMIT',
    limits: limits({ dailyMoney: 250 }),
  },
  { title: 'Slots Reactivation — BR', daysAgo: 55, status: 'DISABLE', limits: limits({ totalMoney: 25000 }) },
  { title: 'Betting Live — KZ', daysAgo: 40, status: 'ACTIVE', limits: limits({ dailyClicks: 15000 }) },
  { title: 'Brand Awareness — EU', daysAgo: 20, status: 'ACTIVE', limits: limits({ dailyShows: 400000 }) },
]

// ---------- ad blocks ----------

const GEO = {
  de: ['DE', 'AT', 'CH', 'NL', 'BE', 'FR'],
  pl: ['PL', 'CZ', 'SK', 'HU', 'RO', 'LT', 'LV', 'EE'],
  latam: ['BR', 'MX', 'AR', 'CL', 'CO', 'PE', 'UY', 'EC'],
  ua: ['UA', 'KZ', 'BY', 'MD', 'AM', 'AZ'],
  br: ['BR', 'PT', 'AR', 'CL', 'MX'],
  kz: ['KZ', 'UZ', 'KG', 'TJ', 'AZ', 'AM', 'TM', 'BY', 'UA'],
  eu: ['DE', 'FR', 'ES', 'IT', 'GB', 'NL', 'PL', 'SE', 'PT', 'IE'],
}

const TRACKER: Record<number, string> = {
  1: 'https://track.example-casino.com',
  2: 'https://track.example-sportsbook.com',
  3: 'https://track.example-crypto.com',
  4: 'https://track.example-poker.com',
  5: 'https://track.example-slots.com',
  6: 'https://track.example-betting.com',
  7: 'https://track.example-brand.com',
}

const DEVICES: Record<FormatKey, DeviceType[]> = {
  'mobile-banner': ['PHONE', 'TABLET'],
  clickunder: ['DESKTOP', 'LAPTOP', 'PHONE', 'TABLET'],
  video: ['DESKTOP', 'LAPTOP', 'PHONE', 'TABLET', 'TV'],
  'brand-logo': ['DESKTOP', 'LAPTOP', 'PHONE', 'TABLET'],
}

interface BlockSpec {
  format: FormatKey
  title: string
  campaignId: number
  status: AdBlockStatus
  daysAgo: number
  workType: WorkType
  price: number
  geo: string[]
  os?: string[]
  browsers?: string[]
  adult?: boolean
  hours?: 'always' | 'business'
  limits?: Limits
  rejectReason?: string
  rejectReasonI18n?: I18nText
  promo: Promo | null
}

function mobilePromo(
  templateId: string,
  headline: string,
  text: string,
  cta: string,
  colors: { bg: string; fg: string; ctaBg: string; ctaFg: string },
): MobilePromo {
  return {
    kind: 'mobile',
    templateId,
    headline,
    text,
    cta,
    imageDataUrl: null,
    position: 'bottom',
    ...colors,
  }
}

function videoPromo(fileName: string, durationSec: number, skipAfterSec = 5): VideoPromo {
  return { kind: 'video', fileName, durationSec, skipAfterSec }
}

function brandPromo(
  title: string,
  userTags: string[],
  systemMarkers: string[],
  languages: string[],
  base: string,
): BrandLogoPromo {
  return {
    kind: 'brand-logo',
    title,
    userTags,
    systemMarkers,
    languages,
    logoVideoName: `${base}.mp4`,
    logoVideoSafariName: `${base}.mov`,
  }
}

const DARK = { bg: '#0F172A', fg: '#FFFFFF', ctaBg: '#FF1923', ctaFg: '#FFFFFF' }
const GREEN = { bg: '#064E3B', fg: '#ECFDF5', ctaBg: '#FBBF24', ctaFg: '#1F2937' }
const LIGHT = { bg: '#FFFFFF', fg: '#0A0A0A', ctaBg: '#0EA5E9', ctaFg: '#FFFFFF' }
const PURPLE = { bg: '#3B0764', fg: '#FAF5FF', ctaBg: '#F59E0B', ctaFg: '#1F2937' }

const BLOCK_SPECS: BlockSpec[] = [
  // 1
  {
    format: 'mobile-banner', title: 'Welcome Bonus Sticker — DE', campaignId: 1, status: 'ACTIVE',
    daysAgo: 115, workType: 'CPM', price: 1.4, geo: GEO.de, os: ['Android', 'iOS'], adult: true,
    promo: mobilePromo('bonus', '100% Welcome Bonus', 'Up to €500 on your first deposit', 'Claim now', DARK),
  },
  // 2
  {
    format: 'mobile-banner', title: 'Free Spins Sticker — AT/CH', campaignId: 1, status: 'ACTIVE',
    daysAgo: 60, workType: 'CPM', price: 1.1, geo: ['AT', 'CH', 'DE', 'NL'], os: ['Android'], adult: true,
    limits: limits({ dailyMoney: 120 }),
    promo: mobilePromo('spins', '50 Free Spins', 'No deposit needed. Play today', 'Get spins', GREEN),
  },
  // 3
  {
    format: 'clickunder', title: 'Casino Pop — DE', campaignId: 1, status: 'ACTIVE',
    daysAgo: 110, workType: 'CPC_1000', price: 38, geo: GEO.de, adult: true, hours: 'business',
    promo: null,
  },
  // 4
  {
    format: 'mobile-banner', title: 'Euro Odds Sticker', campaignId: 2, status: 'ACTIVE',
    daysAgo: 95, workType: 'CPM', price: 1.8, geo: GEO.pl, os: ['Android', 'iOS'], adult: true,
    promo: mobilePromo('odds', 'Boosted Euro Odds', 'Best odds on every match', 'Bet now', LIGHT),
  },
  // 5
  {
    format: 'clickunder', title: 'Sportsbook CPA — PL', campaignId: 2, status: 'ACTIVE',
    daysAgo: 90, workType: 'CPA', price: 9, geo: ['PL', 'CZ', 'SK', 'HU', 'RO'], adult: true,
    hours: 'business', limits: limits({ dailyMoney: 1000 }),
    promo: null,
  },
  // 6
  {
    format: 'video', title: 'Match Preview Video', campaignId: 2, status: 'ACTIVE',
    daysAgo: 50, workType: 'CPM', price: 3.5, geo: ['PL', 'CZ', 'SK', 'HU', 'LT', 'LV'], adult: true,
    promo: videoPromo('match-preview.mp4', 20),
  },
  // 7
  {
    format: 'mobile-banner', title: 'Crypto Bonus Sticker', campaignId: 3, status: 'ACTIVE',
    daysAgo: 80, workType: 'CPM', price: 2.2, geo: GEO.latam, os: ['Android'], adult: true,
    promo: mobilePromo('crypto', 'Deposit with BTC', 'Instant payouts, 200% bonus', 'Play', PURPLE),
  },
  // 8
  {
    format: 'clickunder', title: 'Crypto Casino Pop', campaignId: 3, status: 'ACTIVE',
    daysAgo: 45, workType: 'CPC_1000', price: 45, geo: ['BR', 'MX', 'AR', 'CL', 'CO', 'PE'], adult: true,
    promo: null,
  },
  // 9
  {
    format: 'brand-logo', title: 'Crypto Casino Logo', campaignId: 3, status: 'ACTIVE',
    daysAgo: 30, workType: 'CPM', price: 2.8, geo: ['BR', 'MX', 'AR', 'CL', 'CO'], adult: true,
    promo: brandPromo('Crypto Casino', ['crypto', 'casino'], ['GAMBLING', 'CRYPTO'], ['English', 'Spanish', 'Portugal'], 'logo-casino'),
  },
  // 10
  {
    format: 'mobile-banner', title: 'Rakeback Sticker — UA', campaignId: 4, status: 'PAUSE',
    daysAgo: 65, workType: 'CPM', price: 0.9, geo: GEO.ua, os: ['Android', 'iOS'], adult: true,
    limits: limits({ dailyShows: 60000 }),
    promo: mobilePromo('rakeback', 'Up to 40% Rakeback', 'Weekly rewards for every hand', 'Join', DARK),
  },
  // 11
  {
    format: 'clickunder', title: 'Poker Pop — CIS', campaignId: 4, status: 'PAUSE',
    daysAgo: 60, workType: 'CPC_1000', price: 18, geo: ['UA', 'KZ', 'BY', 'MD'], adult: true,
    hours: 'business',
    promo: null,
  },
  // 12
  {
    format: 'video', title: 'Poker Tournament Video', campaignId: 4, status: 'REJECT',
    daysAgo: 25, workType: 'CPM', price: 2.6, geo: ['UA', 'KZ', 'BY', 'AM'], adult: true,
    rejectReason: 'Creative contains a guaranteed winnings claim, which is prohibited by the moderation policy.',
    rejectReasonI18n: { key: 'guaranteedWinnings' },
    promo: videoPromo('poker-tournament.mp4', 25),
  },
  // 13
  {
    format: 'mobile-banner', title: 'Slots Comeback Sticker', campaignId: 5, status: 'DISABLE',
    daysAgo: 50, workType: 'CPM', price: 1.3, geo: GEO.br, os: ['Android'], adult: true,
    promo: mobilePromo('comeback', 'We Miss You', 'Come back and get 30 free spins', 'Return', GREEN),
  },
  // 14
  {
    format: 'clickunder', title: 'Slots Reactivation Pop', campaignId: 5, status: 'ARCHIVE',
    daysAgo: 52, workType: 'CPA', price: 8, geo: ['BR', 'PT', 'AR'], adult: true,
    promo: null,
  },
  // 15
  {
    format: 'video', title: 'Slots Teaser Video', campaignId: 5, status: 'ARCHIVE',
    daysAgo: 40, workType: 'CPM', price: 2.4, geo: ['BR', 'PT', 'AR', 'CL'], adult: true,
    promo: videoPromo('slots-teaser.mp4', 15, 0),
  },
  // 16
  {
    format: 'clickunder', title: 'Live Betting Pop — KZ', campaignId: 6, status: 'ACTIVE',
    daysAgo: 35, workType: 'CPC_1000', price: 25, geo: GEO.kz, adult: true, hours: 'business',
    limits: limits({ dailyClicks: 10000 }),
    promo: null,
  },
  // 17
  {
    format: 'mobile-banner', title: 'Live Odds Sticker', campaignId: 6, status: 'ACTIVE',
    daysAgo: 12, workType: 'CPM', price: 1.0, geo: ['KZ', 'UZ', 'KG', 'AZ', 'AM'], os: ['Android', 'iOS'], adult: true,
    promo: mobilePromo('live', 'Live Betting', 'In-play odds updated every second', 'Bet live', LIGHT),
  },
  // 18
  {
    format: 'video', title: 'Live Highlights Video', campaignId: 6, status: 'PAUSE',
    daysAgo: 30, workType: 'CPM', price: 4.2, geo: ['KZ', 'UZ', 'BY', 'UA'], adult: true,
    promo: videoPromo('live-highlights.mp4', 30),
  },
  // 19
  {
    format: 'brand-logo', title: 'Brand Logo — EU', campaignId: 7, status: 'ACTIVE',
    daysAgo: 18, workType: 'CPM', price: 2.5, geo: GEO.eu, adult: false,
    promo: brandPromo('Clickable Partner Brand', ['brand', 'awareness'], ['OTHER'], ['English', 'German', 'French'], 'logo-brand'),
  },
  // 20
  {
    format: 'brand-logo', title: 'Brand Logo — EU Alt', campaignId: 7, status: 'REJECT',
    daysAgo: 8, workType: 'CPM', price: 3.0, geo: ['DE', 'FR', 'ES', 'IT', 'GB'], adult: false,
    rejectReason: 'Logo video exceeds the allowed duration of 5 seconds.',
    rejectReasonI18n: { key: 'logoDuration', params: { seconds: 5 } },
    promo: brandPromo('Clickable Partner Brand', ['brand'], ['OTHER'], ['English'], 'logo-brand-alt'),
  },
]

function buildBlock(spec: BlockSpec, id: number, today: Date): AdBlock {
  const targeting: Targeting = {
    geo: spec.geo,
    devices: DEVICES[spec.format],
    os: spec.os ?? [],
    browsers: spec.os ? ['Chrome', 'Safari', 'SamsungBrowser'] : [],
    categories: spec.adult ? ['Adult/Adult'] : ['Mainstream/IAB - Other'],
  }
  const block: AdBlock = {
    id,
    format: spec.format,
    title: spec.title,
    campaignId: spec.campaignId,
    clickUrl: `${TRACKER[spec.campaignId]}/?cid={click_id}&place={place_id}`,
    createdAt: iso(today, spec.daysAgo),
    status: spec.status,
    promo: spec.promo,
    workType: spec.workType,
    price: spec.price,
    targeting,
    limits: spec.limits ?? limits(),
    schedule: schedule(spec.hours ?? 'always', {
      useUserTimeZone: spec.hours === 'business',
    }),
  }
  if (spec.format === 'mobile-banner') block.mobileFormat = 'STICKER_BOTTOM'
  if (spec.rejectReason) block.rejectReason = spec.rejectReason
  if (spec.rejectReasonI18n) block.rejectReasonI18n = spec.rejectReasonI18n
  return block
}

// ---------- messages ----------

function buildMessages(today: Date): Message[] {
  const m = (
    id: number,
    daysAgo: number,
    title: string,
    text: string,
    read: boolean,
    i18n: I18nText,
  ): Message => ({ id, createdAt: iso(today, daysAgo), title, text, read, i18n })
  return [
    m(1, 121, 'Welcome to Clickable', 'Your advertiser account is ready. Create a campaign and add your first ad block.', true,
      { key: 'welcome' }),
    m(2, 82, 'Ad block approved', 'Ad block "Euro Odds Sticker" has passed moderation and is now active.', true,
      { key: 'approved', params: { block: 'Euro Odds Sticker' } }),
    m(3, 68, 'Ad block approved', 'Ad block "Crypto Bonus Sticker" has passed moderation and is now active.', true,
      { key: 'approved', params: { block: 'Crypto Bonus Sticker' } }),
    m(4, 44, 'Low balance', 'Your balance has dropped below the alert threshold of $500. Top up your account to keep campaigns running.', true,
      { key: 'lowBalance' }),
    m(5, 25, 'Ad block rejected', 'Ad block "Poker Tournament Video" was rejected: creative contains a guaranteed winnings claim.', true,
      { key: 'rejectedClaim', params: { block: 'Poker Tournament Video' } }),
    m(6, 11, 'Ad block approved', 'Ad block "Live Odds Sticker" has passed moderation and is now active.', true,
      { key: 'approved', params: { block: 'Live Odds Sticker' } }),
    m(7, 0, 'Campaign limit reached', 'Campaign "Poker Rakeback — UA" has reached its daily limit and was paused until tomorrow.', false,
      { key: 'dailyLimit', params: { campaign: 'Poker Rakeback — UA' } }),
    m(8, 3, 'Ad block rejected', 'Ad block "Brand Logo — EU Alt" was rejected: logo video exceeds the allowed duration.', false,
      { key: 'rejectedDuration', params: { block: 'Brand Logo — EU Alt' } }),
    m(9, 1, 'New GEO available', 'New traffic sources are now available in Kazakhstan, Uzbekistan and Kyrgyzstan.', false,
      { key: 'newGeo' }),
  ]
}

// ---------- payments ----------

// The last payment is 6 days ago (never today); the first predates all spending.
const PAYMENT_DAYS_AGO = [104, 76, 58, 43, 30, 19, 11, 6]
const MAX_DAYS_AGO = 120
// End-of-day running balance never drops below this (ads stop at $0 in a real network).
const MIN_BALANCE = 300

export function createSeedState(today: Date): DemoState {
  const campaigns: Campaign[] = CAMPAIGN_SPECS.map((spec, i) => {
    const campaign: Campaign = {
      id: i + 1,
      title: spec.title,
      createdAt: iso(today, spec.daysAgo),
      status: spec.status,
      limits: spec.limits,
    }
    if (spec.pauseReason) campaign.pauseReason = spec.pauseReason
    return campaign
  })
  const adBlocks: AdBlock[] = BLOCK_SPECS.map((spec, i) => buildBlock(spec, i + 1, today))
  const messages = buildMessages(today)

  // Spent is computed from the generated facts. Every payment is a multiple of
  // 500; the total is the multiple of 500 closest to spent + 4800, so
  // balance = paid - spent lands within 250 of 4800 (exact to the cent).
  // Payments 1..n-1 are sized to keep the end-of-day running balance >= MIN_BALANCE
  // until the next top-up; the last payment takes the remainder of the total.
  const facts = generateFacts({ campaigns, adBlocks }, today)
  const dailyCosts = new Map(
    aggregate(facts, { from: '2000-01-01', to: '2100-01-01', groupBy: ['date'] }).map(
      (row) => [row.key.date as string, row.costs] as const,
    ),
  )
  // cumSpent[k] = money spent up to the end of the day `k` days ago.
  const cumSpent: number[] = []
  let running = 0
  for (let k = MAX_DAYS_AGO; k >= 0; k--) {
    running += dailyCosts.get(format(subDays(today, k), 'yyyy-MM-dd')) ?? 0
    cumSpent[k] = running
  }
  const spent = round2(running)
  const paidTotal = Math.round((spent + TARGET_BALANCE) / 500) * 500

  const amounts: number[] = []
  let paid = 0
  for (let i = 0; i < PAYMENT_DAYS_AGO.length - 1; i++) {
    let need = 0
    for (let k = PAYMENT_DAYS_AGO[i]; k > PAYMENT_DAYS_AGO[i + 1]; k--) {
      need = Math.max(need, cumSpent[k] + MIN_BALANCE - paid)
    }
    const amount = Math.max(500, Math.ceil(need / 500) * 500)
    amounts.push(amount)
    paid += amount
  }
  amounts.push(paidTotal - paid)

  let paidSoFar = 0
  const payments: Payment[] = amounts.map((amount, i) => {
    const daysAgo = PAYMENT_DAYS_AGO[i]
    paidSoFar += amount
    return {
      id: i + 1,
      createdAt: subDays(today, daysAgo).toISOString(),
      type: 'Wire (USD)',
      amount,
      status: 'PAID',
      balanceAfter: round2(paidSoFar - cumSpent[daysAgo]),
    }
  })

  return {
    campaigns,
    adBlocks,
    messages,
    payments,
    profile: {
      email: 'demo@clickable.agency',
      balanceAlertEnabled: true,
      balanceAlert: 500,
      timeZone: 'Europe/Kyiv',
      language: 'en',
    },
    balance: round2(paidTotal - spent),
    nextId: FIRST_USER_ID,
  }
}
