'use client'

import { useTranslations } from 'next-intl'
import { Field, TextInput, Toggle } from '@/components/ui'
import { useDemo } from '@/lib/data/store'
import { validateDateOrder } from '@/lib/validation'
import { useFormReadOnly } from './readOnly'
import { TimeGrid } from './TimeGrid'
import type { AdBlockSectionProps } from './useAdBlockDraft'
import css from './sections.module.css'

/**
 * Body of the Schedule section (the card and its title are rendered by AdBlockForm):
 * TimeGrid 7 × 24 with presets, Use User Time Zone, Start at / Finish at
 * (error key 'schedule.finishAt'; the date order error is also shown live).
 */
export function ScheduleSection({ draft, set, errors }: AdBlockSectionProps) {
  const t = useTranslations('form.schedule')
  const tv = useTranslations('validation')
  const readOnly = useFormReadOnly()
  const timeZone = useDemo((s) => s.profile.timeZone)
  const { schedule } = draft

  const orderError = errors['schedule.finishAt'] ?? validateDateOrder(schedule.startAt, schedule.finishAt)

  return (
    <div className={css.stack}>
      <div className={css.sub}>
        <p className={css.label}>{t('grid')}</p>
        <TimeGrid
          value={schedule.grid}
          disabled={readOnly}
          onChange={(grid) => set('schedule', (s) => ({ ...s, grid }))}
        />
      </div>

      <div className={css.sub}>
        <Toggle
          checked={schedule.useUserTimeZone}
          disabled={readOnly}
          onChange={(on) => set('schedule', (s) => ({ ...s, useUserTimeZone: on }))}
          label={t('userTimeZone')}
          description={schedule.useUserTimeZone ? t('userTimeZoneOn') : t('userTimeZoneOff', { tz: timeZone })}
        />
      </div>

      <div className={`${css.sub} ${css.row2}`}>
        <Field label={t('startAt')} id="schedule-startAt" hint={t('dateHint')}>
          <TextInput
            type="datetime-local"
            name="startAt"
            value={schedule.startAt ?? ''}
            disabled={readOnly}
            onChange={(e) => {
              const v = e.target.value
              set('schedule', (s) => ({ ...s, startAt: v || null }))
            }}
          />
        </Field>
        <Field
          label={t('finishAt')}
          id="schedule-finishAt"
          hint={t('dateHint')}
          error={orderError ? tv(orderError) : undefined}
        >
          <TextInput
            type="datetime-local"
            name="finishAt"
            value={schedule.finishAt ?? ''}
            min={schedule.startAt ?? undefined}
            disabled={readOnly}
            onChange={(e) => {
              const v = e.target.value
              set('schedule', (s) => ({ ...s, finishAt: v || null }))
            }}
          />
        </Field>
      </div>
    </div>
  )
}
