'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Badge, Button, Card, Field, MultiSelect, NumberInput, Select, Skeleton, TextInput, Toggle, useToast } from '@/components/ui'
import { PageHeader } from '@/components/shell/PageHeader'
import type { Locale } from '@/i18n/routing'
import { switchLocalePath } from '@/i18n/switchLocale'
import { getToday, useDemo, useDemoHydrated } from '@/lib/data/store'
import { fmtMoneyWhole } from '@/lib/format'
import { parseNumber, validateNonNegative, type FieldError } from '@/lib/validation'
import { PasswordInput } from '../auth/PasswordInput'
import { buildTimeZoneOptions } from './timeZones'
import styles from './ProfileForm.module.css'

const PASSWORD_MIN = 8

// ---------- Account ----------

function AccountCard() {
  const t = useTranslations('profile.account')
  const email = useDemo((s) => s.profile.email)
  return (
    <Card title={t('title')} description={t('description')}>
      <div className={styles.fields}>
        <Field label={t('email')} hint={t('note')}>
          <TextInput
            type="email"
            value={email}
            readOnly
            suffix={
              <Badge tone="neutral" size="sm">
                {t('demoBadge')}
              </Badge>
            }
          />
        </Field>
      </div>
    </Card>
  )
}

// ---------- Password ----------

interface PasswordErrors {
  current: FieldError | null
  next: FieldError | null
  confirm: FieldError | null
}

function validatePasswords(current: string, next: string, confirm: string): PasswordErrors {
  return {
    current: current === '' ? 'required' : null,
    next: next.length < PASSWORD_MIN ? 'passwordLength' : null,
    confirm: confirm !== next ? 'passwordMatch' : null,
  }
}

function PasswordCard() {
  const t = useTranslations('profile.password')
  const tv = useTranslations('validation')
  const tt = useTranslations('toast')
  const toast = useToast()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const errors = validatePasswords(current, next, confirm)
  const message = (e: FieldError | null): string | undefined =>
    submitted && e ? tv(e, { min: PASSWORD_MIN }) : undefined

  const onSubmit = (ev: FormEvent) => {
    ev.preventDefault()
    setSubmitted(true)
    if (errors.current || errors.next || errors.confirm) return
    // Demo: nothing is stored.
    toast.show({ kind: 'success', text: tt('passwordChanged') })
    setCurrent('')
    setNext('')
    setConfirm('')
    setSubmitted(false)
  }

  return (
    <Card title={t('title')} description={t('description', { min: PASSWORD_MIN })}>
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <div className={styles.fields}>
          <Field label={t('current')} error={message(errors.current)}>
            <PasswordInput
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </Field>
          <Field label={t('new')} error={message(errors.next)}>
            <PasswordInput autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          </Field>
          <Field label={t('confirm')} error={message(errors.confirm)}>
            <PasswordInput
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </Field>
        </div>
        <div className={styles.footer}>
          <Button type="submit" variant="dark">
            {t('save')}
          </Button>
          <span className={styles.note}>{t('demoNote')}</span>
        </div>
      </form>
    </Card>
  )
}

// ---------- Notifications ----------

function NotificationsCard() {
  const t = useTranslations('profile.notifications')
  const tv = useTranslations('validation')
  const tt = useTranslations('toast')
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const toast = useToast()
  const profile = useDemo((s) => s.profile)
  const updateProfile = useDemo((s) => s.updateProfile)
  const [enabled, setEnabled] = useState(profile.balanceAlertEnabled)
  // uk users type and read a decimal comma; parseNumber accepts both.
  const show = (n: number): string => (locale === 'uk' ? String(n).replace('.', ',') : String(n))
  const [amount, setAmount] = useState(show(profile.balanceAlert))
  const [submitted, setSubmitted] = useState(false)

  const error = enabled ? validateNonNegative(amount) : null
  const message = submitted && error ? tv(error, { min: fmtMoneyWhole(0, locale) }) : undefined

  const onSubmit = (ev: FormEvent) => {
    ev.preventDefault()
    setSubmitted(true)
    if (error) return
    const parsed = parseNumber(amount)
    // A disabled alert keeps the previous threshold.
    const threshold = enabled && parsed !== null ? Math.round(parsed * 100) / 100 : profile.balanceAlert
    updateProfile({ balanceAlertEnabled: enabled, balanceAlert: threshold })
    setAmount(show(threshold))
    setSubmitted(false)
    toast.show({ kind: 'success', text: tt('profileSaved') })
  }

  return (
    <Card title={t('title')} description={t('description')}>
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <div className={styles.fields}>
          <Toggle checked={enabled} onChange={setEnabled} label={t('enable')} description={t('enableHint')} />
          <Field label={t('threshold')} hint={t('thresholdHint')} error={message}>
            <NumberInput
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={!enabled}
              prefix="$"
              suffix="USD"
            />
          </Field>
        </div>
        <div className={styles.footer}>
          <Button type="submit" variant="dark">
            {t('save')}
          </Button>
        </div>
      </form>
    </Card>
  )
}

// ---------- Preferences ----------

function PreferencesCard() {
  const t = useTranslations('profile.preferences')
  const tn = useTranslations('shell.locales')
  const tt = useTranslations('toast')
  const toast = useToast()
  const profile = useDemo((s) => s.profile)
  const updateProfile = useDemo((s) => s.updateProfile)
  // The interface language is the one actually in use, whatever the stored profile says.
  const activeLocale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const [timeZone, setTimeZone] = useState(profile.timeZone)
  const [language, setLanguage] = useState<Locale>(activeLocale)
  // The zone list and its offsets are computed for today, on the client only.
  const zones = useMemo(() => buildTimeZoneOptions(getToday(), [profile.timeZone]), [profile.timeZone])

  const onSubmit = (ev: FormEvent) => {
    ev.preventDefault()
    if (!timeZone) return
    const languageChanged = language !== activeLocale
    updateProfile({ timeZone, language })
    if (languageChanged) {
      // Same page, other locale (full navigation, like the header language switch).
      window.location.assign(switchLocalePath(window.location.pathname, window.location.search, language))
      return
    }
    toast.show({ kind: 'success', text: tt('profileSaved') })
  }

  return (
    <Card title={t('title')} description={t('description')}>
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <div className={styles.fields}>
          <Field label={t('timeZone')}>
            <MultiSelect<string>
              single
              searchable
              options={zones}
              value={timeZone ? [timeZone] : []}
              onChange={(v) => setTimeZone(v[0] ?? '')}
              placeholder={t('timeZonePlaceholder')}
            />
          </Field>
          <Field label={t('language')}>
            <Select<Locale>
              options={[
                { value: 'en', label: tn('en.name') },
                { value: 'uk', label: tn('uk.name') },
              ]}
              value={language}
              onChange={setLanguage}
            />
          </Field>
        </div>
        <div className={styles.footer}>
          <Button type="submit" variant="dark" disabled={!timeZone}>
            {t('save')}
          </Button>
        </div>
      </form>
    </Card>
  )
}

// ---------- Page ----------

function CardSkeleton() {
  return (
    <div className={styles.skeleton} aria-hidden="true">
      <Skeleton width={140} height={20} radius={8} />
      <Skeleton width="60%" height={12} />
      <Skeleton height={44} radius={8} />
      <Skeleton height={44} radius={8} />
      <Skeleton width={120} height={44} radius={999} />
    </div>
  )
}

export function ProfileForm() {
  const t = useTranslations('profile')
  const tn = useTranslations('nav')
  const hydrated = useDemoHydrated()

  return (
    <>
      <PageHeader eyebrow={tn('profile')} title={t('title')} />
      <div className={styles.grid}>
        <div className={styles.column}>
          {hydrated ? (
            <>
              <AccountCard />
              <PasswordCard />
            </>
          ) : (
            <>
              <CardSkeleton />
              <CardSkeleton />
            </>
          )}
        </div>
        <div className={styles.column}>
          {hydrated ? (
            <>
              <NotificationsCard />
              <PreferencesCard />
            </>
          ) : (
            <>
              <CardSkeleton />
              <CardSkeleton />
            </>
          )}
        </div>
      </div>
    </>
  )
}
