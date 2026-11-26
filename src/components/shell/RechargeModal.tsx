'use client'

import { useId, useRef, useState, type FormEvent } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { CircleCheck, Landmark } from 'lucide-react'
import type { Locale } from '@/i18n/routing'
import { Link } from '@/i18n/navigation'
import { fmtMoney, fmtMoneyWhole } from '@/lib/format'
import { parseNumber } from '@/lib/validation'
import { useDemo, useDemoHydrated } from '@/lib/data/store'
import { Badge, Button, Field, Modal, NumberInput, Skeleton, buttonClassName, useToast } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import styles from './RechargeModal.module.css'

export const RECHARGE_MIN = 100
export const RECHARGE_MAX = 1_000_000
export const QUICK_AMOUNTS = [500, 1000, 5000, 10000] as const

/** Demo bank details (data, not UI text). */
export const DEMO_BANK = {
  beneficiary: 'Demo Payments Ltd.',
  iban: 'DEMO 0000 0000 0000 0000',
  swift: 'DEMOXXXX',
} as const

export type RechargeAmountError = 'required' | 'number' | 'min' | 'max'

/** Empty → required, not a number → number, < 100 (incl. negative) → min, > 1 000 000 → max. */
export function validateRechargeAmount(raw: string): RechargeAmountError | null {
  if (raw.trim() === '') return 'required'
  const n = parseNumber(raw)
  if (n === null) return 'number'
  if (n < RECHARGE_MIN) return 'min'
  if (n > RECHARGE_MAX) return 'max'
  return null
}

export const invoiceRef = (paymentId: number) => `INV-${paymentId}`

export interface RechargeModalProps {
  open: boolean
  onClose: () => void
}

/**
 * Balance recharge: amount (100 – 1 000 000, quick amounts), Wire (USD), demo bank details.
 * "Request invoice" creates a PENDING payment via `requestInvoice` and shows a success screen.
 * Form state lives in the component; remount it (key) to start over.
 */
export function RechargeModal({ open, onClose }: RechargeModalProps) {
  const t = useTranslations('shell.recharge')
  const tv = useTranslations('validation')
  const tc = useTranslations('common')
  const locale = useLocale() as Locale
  const toast = useToast()
  const hydrated = useDemoHydrated()
  const nextId = useDemo((s) => s.nextId)
  const formId = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  const [raw, setRaw] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [done, setDone] = useState<{ id: number; amount: number } | null>(null)

  const error = validateRechargeAmount(raw)
  const shownError = submitted ? error : null
  const errorText =
    shownError === 'min'
      ? tv('min', { min: fmtMoneyWhole(RECHARGE_MIN, locale) })
      : shownError === 'max'
        ? tv('max', { max: fmtMoneyWhole(RECHARGE_MAX, locale) })
        : shownError
          ? tv(shownError)
          : undefined
  const parsed = error ? null : parseNumber(raw)

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    setSubmitted(true)
    if (error || parsed === null) {
      inputRef.current?.focus()
      return
    }
    const amount = Math.round(parsed * 100) / 100
    const id = useDemo.getState().requestInvoice(amount)
    toast.show({ kind: 'success', text: t('requested', { id: invoiceRef(id) }) })
    setDone({ id, amount })
  }

  const details = (reference: number | null) => (
    <section className={styles.details} aria-label={t('details')}>
      <div className={styles.detailsHead}>
        <span className={styles.detailsTitle}>{t('details')}</span>
        <Badge tone="warning" size="sm">
          {t('demoBadge')}
        </Badge>
      </div>
      <dl className={styles.dl}>
        <div className={styles.row}>
          <dt>{t('beneficiary')}</dt>
          <dd>{DEMO_BANK.beneficiary}</dd>
        </div>
        <div className={styles.row}>
          <dt>{t('iban')}</dt>
          <dd className={styles.mono}>{DEMO_BANK.iban}</dd>
        </div>
        <div className={styles.row}>
          <dt>{t('swift')}</dt>
          <dd className={styles.mono}>{DEMO_BANK.swift}</dd>
        </div>
        <div className={styles.row}>
          <dt>{t('reference')}</dt>
          <dd className={cx(styles.mono, styles.reference)}>
            {reference === null ? <Skeleton width={72} height={14} /> : invoiceRef(reference)}
          </dd>
        </div>
      </dl>
      <p className={styles.note}>{t('demoNote')}</p>
    </section>
  )

  if (done) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        eyebrow={t('eyebrow')}
        title={t('requested', { id: invoiceRef(done.id) })}
        footer={
          <>
            <Link
              href="/advertiser/profile/balance/"
              className={buttonClassName({ variant: 'secondary' })}
              onClick={onClose}
            >
              {t('goToBalance')}
            </Link>
            <Button variant="dark" onClick={onClose}>
              {t('done')}
            </Button>
          </>
        }
      >
        <div className={styles.success}>
          <CircleCheck className={styles.successIcon} aria-hidden="true" />
          <div className={styles.successText}>
            <span className={styles.successAmount}>{fmtMoney(done.amount, locale)}</span>
            <span>{t('successText', { ref: invoiceRef(done.id) })}</span>
          </div>
        </div>
        {details(done.id)}
      </Modal>
    )
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow={t('eyebrow')}
      title={t('title')}
      description={t('description')}
      initialFocusRef={inputRef}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {tc('cancel')}
          </Button>
          <Button variant="primary" type="submit" form={formId} disabled={!hydrated}>
            {t('submit')}
          </Button>
        </>
      }
    >
      <form id={formId} className={styles.form} onSubmit={submit} noValidate>
        <div className={styles.amountBlock}>
          <Field
            label={t('amount')}
            required
            error={errorText}
            hint={t('amountHint', {
              min: fmtMoneyWhole(RECHARGE_MIN, locale),
              max: fmtMoneyWhole(RECHARGE_MAX, locale),
            })}
          >
            <NumberInput
              ref={inputRef}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              prefix="$"
              suffix="USD"
              autoComplete="off"
            />
          </Field>
          <div className={styles.quick} role="group" aria-label={t('quickAmounts')}>
            {QUICK_AMOUNTS.map((a) => (
              <button
                key={a}
                type="button"
                className={styles.chip}
                aria-pressed={parsed === a}
                onClick={() => {
                  setRaw(String(a))
                  inputRef.current?.focus()
                }}
              >
                {fmtMoneyWhole(a, locale)}
              </button>
            ))}
          </div>
        </div>

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>{t('method')}</legend>
          <label className={styles.method}>
            <input type="radio" name="recharge-method" value="wire" defaultChecked className={styles.radio} />
            <span className={styles.methodIcon} aria-hidden="true">
              <Landmark />
            </span>
            <span className={styles.methodText}>
              <span className={styles.methodName}>{t('wire')}</span>
              <span className={styles.methodHint}>{t('wireHint')}</span>
            </span>
            <span className={styles.radioMark} aria-hidden="true" />
          </label>
        </fieldset>

        {details(hydrated ? nextId : null)}
      </form>
    </Modal>
  )
}
