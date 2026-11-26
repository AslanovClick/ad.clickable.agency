'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { ArrowLeft, MailCheck } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { Button, Field, TextInput, buttonClassName } from '@/components/ui'
import { validateEmail } from '@/lib/validation'
import styles from './auth.module.css'

/** Fake password reset: e-mail → "Check your inbox" confirmation (nothing is sent). */
export function ForgotForm() {
  const t = useTranslations('auth')
  const tv = useTranslations('validation')
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const sentTitle = useRef<HTMLHeadingElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const returning = useRef(false)

  const error = validateEmail(email)

  useEffect(() => {
    if (sentTo !== null) sentTitle.current?.focus()
    else if (returning.current) inputRef.current?.focus()
  }, [sentTo])

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitted(true)
    if (error) {
      inputRef.current?.focus()
      return
    }
    setSentTo(email.trim())
  }

  if (sentTo !== null) {
    return (
      <div>
        <span className={styles.sentIcon} aria-hidden="true">
          <MailCheck />
        </span>
        <h1 ref={sentTitle} tabIndex={-1} className={styles.title}>
          {t('forgot.sentTitle')}
        </h1>
        <p className={`${styles.lead} ${styles.sentText}`}>
          {t.rich('forgot.sentText', { email: sentTo, b: (chunks) => <b>{chunks}</b> })}
        </p>
        <div className={styles.actions}>
          <Link href="/site/login/" className={buttonClassName({ variant: 'dark', fullWidth: true })}>
            {t('forgot.back')}
          </Link>
          <Button
            variant="ghost"
            fullWidth
            onClick={() => {
              returning.current = true
              setSubmitted(false)
              setSentTo(null)
            }}
          >
            {t('forgot.retry')}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className={styles.head}>
        <h1 className={styles.title}>{t('forgot.title')}</h1>
        <p className={styles.lead}>{t('forgot.lead')}</p>
      </div>

      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <Field label={t('email')} id="forgot-email" error={submitted && error ? tv(error) : undefined} required>
          <TextInput
            ref={inputRef}
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Button type="submit" variant="primary" fullWidth className={styles.submit}>
          {t('forgot.submit')}
        </Button>
      </form>

      <p className={styles.alt}>
        <Link href="/site/login/" className={styles.back}>
          <ArrowLeft aria-hidden="true" />
          {t('forgot.back')}
        </Link>
      </p>
    </>
  )
}
