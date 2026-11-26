'use client'

import { useState, type FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { ArrowRight, CircleExclamationPoint } from 'lucide-react'
import { Link, useRouter } from '@/i18n/navigation'
import { Button, Checkbox, Field, TextInput } from '@/components/ui'
import { validateEmail, type FieldError } from '@/lib/validation'
import { PasswordInput } from './PasswordInput'
import styles from './auth.module.css'

export const PASSWORD_MIN = 8

type SignupErrors = {
  email: FieldError | null
  password: FieldError | null
  confirm: FieldError | null
  consent: 'consent' | null
}

export function validateSignup(v: {
  email: string
  password: string
  confirm: string
  consent: boolean
}): SignupErrors {
  return {
    email: validateEmail(v.email),
    password: v.password === '' ? 'required' : v.password.length < PASSWORD_MIN ? 'passwordLength' : null,
    confirm: v.confirm === '' ? 'required' : v.confirm !== v.password ? 'passwordMatch' : null,
    consent: v.consent ? null : 'consent',
  }
}

const ORDER = ['email', 'password', 'confirm', 'consent'] as const

/** Fake sign up: validates, then opens the cabinet home with the welcome toast (`?welcome=1`). */
export function SignupForm() {
  const t = useTranslations('auth')
  const tv = useTranslations('validation')
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [consent, setConsent] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [pending, setPending] = useState(false)

  const errors = validateSignup({ email, password, confirm, consent })
  const show = (e: FieldError | 'consent' | null) =>
    submitted && e ? tv(e, { min: String(PASSWORD_MIN) }) : undefined

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitted(true)
    const first = ORDER.find((k) => errors[k] !== null)
    if (first) {
      document.getElementById(`signup-${first}`)?.focus()
      return
    }
    setPending(true)
    router.push('/advertiser/home/?welcome=1')
  }

  const consentError = show(errors.consent)

  return (
    <>
      <div className={styles.head}>
        <h1 className={styles.title}>{t('signup.title')}</h1>
        <p className={styles.lead}>{t('signup.lead')}</p>
      </div>

      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <Field label={t('email')} id="signup-email" error={show(errors.email)} required>
          <TextInput
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field
          label={t('password')}
          id="signup-password"
          hint={t('passwordHint', { min: PASSWORD_MIN })}
          error={show(errors.password)}
          required
        >
          <PasswordInput
            name="new-password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Field label={t('confirmPassword')} id="signup-confirm" error={show(errors.confirm)} required>
          <PasswordInput
            name="confirm-password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>
        <div className={styles.consent}>
          <Checkbox
            id="signup-consent"
            name="consent"
            checked={consent}
            onChange={setConsent}
            label={t('signup.consent')}
            aria-invalid={consentError ? true : undefined}
            aria-describedby={consentError ? 'signup-consent-error' : undefined}
          />
          {consentError && (
            <p id="signup-consent-error" className={styles.error}>
              <CircleExclamationPoint aria-hidden="true" />
              <span>{consentError}</span>
            </p>
          )}
        </div>
        <Button
          type="submit"
          variant="primary"
          fullWidth
          loading={pending}
          iconRight={<ArrowRight />}
          className={styles.submit}
        >
          {t('signup.submit')}
        </Button>
      </form>

      <p className={styles.alt}>
        {t('signup.haveAccount')}
        <Link href="/site/login/">{t('signup.toLogin')}</Link>
      </p>
    </>
  )
}
