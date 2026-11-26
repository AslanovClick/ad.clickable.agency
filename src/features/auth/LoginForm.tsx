'use client'

import { useState, type FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { ArrowRight, Info } from 'lucide-react'
import { Link, useRouter } from '@/i18n/navigation'
import { Button, Field, TextInput } from '@/components/ui'
import { validateEmail } from '@/lib/validation'
import { PasswordInput } from './PasswordInput'
import styles from './auth.module.css'

export const DEMO_EMAIL = 'demo@clickable.agency'
export const DEMO_PASSWORD = 'demo1234'

/** Fake log in: prefilled demo account, any valid e-mail + non-empty password opens the cabinet. */
export function LoginForm() {
  const t = useTranslations('auth')
  const tv = useTranslations('validation')
  const router = useRouter()
  const [email, setEmail] = useState(DEMO_EMAIL)
  const [password, setPassword] = useState(DEMO_PASSWORD)
  const [submitted, setSubmitted] = useState(false)
  const [pending, setPending] = useState(false)

  const errors = {
    email: validateEmail(email),
    password: password === '' ? ('required' as const) : null,
  }
  const show = (e: string | null) => (submitted && e ? tv(e) : undefined)

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitted(true)
    if (errors.email || errors.password) {
      const first = errors.email ? 'login-email' : 'login-password'
      document.getElementById(first)?.focus()
      return
    }
    setPending(true)
    router.push('/advertiser/home/')
  }

  return (
    <>
      <div className={styles.head}>
        <h1 className={styles.title}>{t('login.title')}</h1>
        <p className={styles.lead}>{t('login.lead')}</p>
      </div>

      <p className={styles.demo}>
        <Info aria-hidden="true" />
        <span>{t('demoNote')}</span>
      </p>

      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <Field label={t('email')} id="login-email" error={show(errors.email)} required>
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
          id="login-password"
          error={show(errors.password)}
          required
          labelAside={
            <Link href="/site/forgot-password/" className={styles.textLink}>
              {t('login.forgot')}
            </Link>
          }
        >
          <PasswordInput
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Button
          type="submit"
          variant="primary"
          fullWidth
          loading={pending}
          iconRight={<ArrowRight />}
          className={styles.submit}
        >
          {t('login.submit')}
        </Button>
      </form>

      <p className={styles.alt}>
        {t('login.noAccount')}
        <Link href="/site/signup/">{t('login.toSignup')}</Link>
      </p>
    </>
  )
}
