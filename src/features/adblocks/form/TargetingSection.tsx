'use client'

import { useId } from 'react'
import { useTranslations } from 'next-intl'
import { Check, CircleExclamationPoint } from 'lucide-react'
import { cx } from '@/components/ui/internal/cx'
import { FORMATS } from '@/lib/data/formats'
import { BROWSERS, OS_LIST } from '@/lib/data/reference'
import type { DeviceType, Targeting } from '@/lib/data/types'
import { CategoryPicker } from './CategoryPicker'
import { DEVICE_ICON } from './devices'
import { GeoPicker } from './GeoPicker'
import { ListPicker } from './ListPicker'
import { useFormReadOnly } from './readOnly'
import type { AdBlockSectionProps } from './useAdBlockDraft'
import css from './sections.module.css'
import styles from './TargetingSection.module.css'

/** Geo, Device type (min 1), OS, Browser, Category. */
export function TargetingSection({ format, draft, set, errors }: AdBlockSectionProps) {
  const t = useTranslations('form')
  const readOnly = useFormReadOnly()
  const devicesLabelId = useId()
  const devicesErrorId = useId()
  const targeting = draft.targeting
  const patch = <K extends keyof Targeting>(key: K, value: Targeting[K]) =>
    set('targeting', (prev) => ({ ...prev, [key]: value }))

  const formatDevices = FORMATS[format].devices
  const toggleDevice = (d: DeviceType, on: boolean) => {
    const next = on ? [...targeting.devices, d] : targeting.devices.filter((x) => x !== d)
    // Keep the format's order.
    patch('devices', formatDevices.filter((x) => next.includes(x)))
  }
  const devicesInvalid = !!errors.devices

  return (
    <div className={css.stack}>
      <div className={css.sub}>
        <GeoPicker value={targeting.geo} onChange={(v) => patch('geo', v)} />
      </div>

      <div
        className={css.sub}
        role="group"
        aria-labelledby={devicesLabelId}
        aria-describedby={devicesInvalid ? devicesErrorId : undefined}
      >
        <p className={cx(css.label, devicesInvalid && css.labelInvalid)} id={devicesLabelId}>
          {t('devices')}
          <span className={css.required} aria-hidden="true">
            *
          </span>
        </p>
        <div className={cx(styles.devices, devicesInvalid && styles.devicesInvalid)}>
          {formatDevices.map((d) => {
            const Icon = DEVICE_ICON[d]
            const on = targeting.devices.includes(d)
            return (
              <label key={d} className={cx(styles.device, on && styles.deviceOn, readOnly && styles.deviceDisabled)}>
                <input
                  type="checkbox"
                  className={styles.deviceInput}
                  checked={on}
                  disabled={readOnly}
                  aria-invalid={devicesInvalid || undefined}
                  onChange={(e) => toggleDevice(d, e.target.checked)}
                />
                <Icon className={styles.deviceIcon} aria-hidden="true" />
                <span className={styles.deviceLabel}>{t(`device.${d}`)}</span>
                <span className={styles.deviceCheck} aria-hidden="true">
                  <Check strokeWidth={3} />
                </span>
              </label>
            )
          })}
        </div>
        {devicesInvalid && (
          <p className={css.error} id={devicesErrorId}>
            <CircleExclamationPoint aria-hidden="true" />
            <span>{t('devicesRequired')}</span>
          </p>
        )}
      </div>

      <div className={cx(css.sub, css.row2)}>
        <ListPicker
          label={t('os')}
          id="adblock-os"
          options={OS_LIST}
          value={targeting.os}
          onChange={(v) => patch('os', v)}
          placeholder={t('osPlaceholder')}
        />
        <ListPicker
          label={t('browser')}
          id="adblock-browsers"
          options={BROWSERS}
          value={targeting.browsers}
          onChange={(v) => patch('browsers', v)}
          placeholder={t('browserPlaceholder')}
        />
      </div>

      <CategoryPicker value={targeting.categories} onChange={(v) => patch('categories', v)} />
    </div>
  )
}
