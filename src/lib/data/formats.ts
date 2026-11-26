import type { DeviceType, FormatKey, StatColumn, WorkType } from './types'

export const FORMAT_KEYS: FormatKey[] = ['mobile-banner', 'clickunder', 'video', 'brand-logo']

export interface FormatMeta {
  key: FormatKey
  color: string
  workTypes: WorkType[]
  devices: DeviceType[]
  limitTabs: ('clicks' | 'shows' | 'budget')[]
  statColumns: StatColumn[]
  hasCreative: boolean
  canAddFromCampaign: boolean
}

const VIDEO_STAT_COLUMNS: StatColumn[] = [
  'date',
  'costs',
  'place',
  'campaign',
  'adBlock',
  'geo',
  'ctr',
  'cpm',
  'cpc',
  'shows',
  'clicks',
  'preLeads',
  'leads',
]

export const FORMATS: Record<FormatKey, FormatMeta> = {
  'mobile-banner': {
    key: 'mobile-banner',
    color: '#0EA5E9',
    workTypes: ['CPM'],
    devices: ['TABLET', 'PHONE'],
    limitTabs: ['clicks', 'shows', 'budget'],
    statColumns: [
      'date',
      'costs',
      'format',
      'place',
      'campaign',
      'adBlock',
      'geo',
      'ctr',
      'cpm',
      'cpc',
      'shows',
      'clicks',
      'preLeads',
      'leads',
    ],
    hasCreative: true,
    canAddFromCampaign: true,
  },
  clickunder: {
    key: 'clickunder',
    color: '#7C3AED',
    workTypes: ['CPC_1000', 'CPA'],
    devices: ['TV', 'DESKTOP', 'LAPTOP', 'TABLET', 'PHONE', 'OTHER'],
    limitTabs: ['clicks', 'budget'],
    statColumns: [
      'date',
      'costs',
      'place',
      'campaign',
      'adBlock',
      'geo',
      'cpc',
      'clicks',
      'preLeads',
      'leads',
    ],
    hasCreative: false,
    canAddFromCampaign: true,
  },
  video: {
    key: 'video',
    color: '#EC4899',
    workTypes: ['CPM'],
    devices: ['TV', 'DESKTOP', 'LAPTOP', 'TABLET', 'PHONE', 'OTHER'],
    limitTabs: ['clicks', 'shows', 'budget'],
    statColumns: VIDEO_STAT_COLUMNS,
    hasCreative: true,
    canAddFromCampaign: false,
  },
  'brand-logo': {
    key: 'brand-logo',
    color: '#F59E0B',
    workTypes: ['CPM'],
    devices: ['TV', 'DESKTOP', 'LAPTOP', 'TABLET', 'PHONE', 'CLOCK', 'OTHER'],
    limitTabs: ['clicks', 'shows', 'budget'],
    statColumns: VIDEO_STAT_COLUMNS,
    hasCreative: true,
    canAddFromCampaign: false,
  },
}

export const SUMMARY_COLUMNS: StatColumn[] = [
  'date',
  'type',
  'costs',
  'campaign',
  'cpc',
  'shows',
  'clicks',
  'preLeads',
  'leads',
]
