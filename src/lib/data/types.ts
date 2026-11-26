export type FormatKey = 'mobile-banner' | 'clickunder' | 'video' | 'brand-logo'
export type CampaignStatus = 'ACTIVE' | 'PAUSE' | 'DISABLE'
export type AdBlockStatus = 'ACTIVE' | 'REVIEW' | 'REJECT' | 'PAUSE' | 'DISABLE' | 'ARCHIVE'
export type WorkType = 'CPM' | 'CPC_1000' | 'CPA'
export type DeviceType = 'TV' | 'DESKTOP' | 'LAPTOP' | 'TABLET' | 'PHONE' | 'CLOCK' | 'OTHER'
export type Region = 'Russia' | 'CIS' | 'Africa' | 'Asia' | 'Europe' | 'North America' | 'Oceania' | 'South America' | 'Other'

export interface Limits {
  dailyClicks: number
  totalClicks: number
  dailyShows: number
  totalShows: number
  dailyMoney: number
  totalMoney: number
}

export interface Schedule {
  grid: boolean[][] // 7 rows Mon..Sun × 24
  useUserTimeZone: boolean
  startAt: string | null
  finishAt: string | null
}

export interface Targeting {
  geo: string[] // ISO codes, [] = all
  devices: DeviceType[]
  os: string[] // [] = All
  browsers: string[] // [] = All
  categories: string[] // 'Adult/Adult' | 'Mainstream/music' | 'Mainstream/IAB - Other'
}

export interface MobilePromo {
  kind: 'mobile'
  templateId: string
  headline: string
  text: string
  cta: string
  imageDataUrl: string | null
  bg: string
  fg: string
  ctaBg: string
  ctaFg: string
  position: 'top' | 'bottom'
}

export interface BrandLogoPromo {
  kind: 'brand-logo'
  title: string
  userTags: string[]
  systemMarkers: string[]
  languages: string[]
  logoVideoName: string | null
  logoVideoSafariName: string | null
}

export interface VideoPromo {
  kind: 'video'
  fileName: string | null
  durationSec: number | null
  skipAfterSec: number
}

export type Promo = MobilePromo | BrandLogoPromo | VideoPromo

/** Translatable seed text: a message key plus ICU params. The stored plain text is the fallback. */
export interface I18nText {
  key: string
  params?: Record<string, string | number>
}

export interface Campaign {
  id: number
  title: string
  createdAt: string
  status: CampaignStatus
  pauseReason?: 'DAILY_LIMIT' | 'BALANCE'
  limits: Limits
}

export interface AdBlock {
  id: number
  format: FormatKey
  title: string
  campaignId: number
  clickUrl: string
  createdAt: string
  status: AdBlockStatus
  reviewUntil?: number
  rejectReason?: string
  /** Seed blocks: translatable reject reason (`adblocks.rejectReasons.<key>`). */
  rejectReasonI18n?: I18nText
  mobileFormat?: 'STICKER_BOTTOM'
  promo: Promo | null
  workType: WorkType
  price: number
  targeting: Targeting
  limits: Limits
  schedule: Schedule
}

export interface Message {
  id: number
  createdAt: string
  title: string
  text: string
  read: boolean
  /** Seed messages: translatable title/text (`messages.seedMessages.<key>.title|text`). */
  i18n?: I18nText
}

export interface Payment {
  id: number
  createdAt: string
  type: 'Wire (USD)'
  amount: number
  status: 'PENDING' | 'PAID'
  balanceAfter: number | null
}

export interface Profile {
  email: string
  balanceAlertEnabled: boolean
  balanceAlert: number
  timeZone: string
  language: 'en' | 'uk'
}

export interface DemoState {
  campaigns: Campaign[]
  adBlocks: AdBlock[]
  messages: Message[]
  payments: Payment[]
  profile: Profile
  balance: number
  nextId: number
}

export type Dimension = 'date' | 'type' | 'format' | 'campaign' | 'adBlock' | 'place' | 'geo'
export type Metric = 'costs' | 'shows' | 'clicks' | 'ctr' | 'cpm' | 'cpc' | 'preLeads' | 'leads'
export type StatColumn = Dimension | Metric
