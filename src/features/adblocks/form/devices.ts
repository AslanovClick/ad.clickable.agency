import { CircleEllipsis, Laptop, Monitor, Smartphone, Tablet, Tv, Watch, type LucideIcon } from 'lucide-react'
import type { DeviceType } from '@/lib/data/types'

export const DEVICE_ICON: Record<DeviceType, LucideIcon> = {
  TV: Tv,
  DESKTOP: Monitor,
  LAPTOP: Laptop,
  TABLET: Tablet,
  PHONE: Smartphone,
  CLOCK: Watch,
  OTHER: CircleEllipsis,
}
