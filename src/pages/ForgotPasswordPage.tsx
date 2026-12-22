import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { forgotPassword } from '../features/auth/auth.api'
import { useTranslation } from '../i18n/useTranslation'
import { getLanguageFromPath, getLocalizedPath } from '../i18n/routing'
import './ForgotPasswordPage.css'

function ForgotPasswordPage() {
  const { t } = useTranslation()
  const location = useLocation()
  const language = getLanguageFromPath(location.pathname)

  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(false)

    const normalizedEmail = email.trim()

    if (!normalizedEmail) {
      setError(t('auth.emailRequired'))
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError(t('auth.invalidEmail'))
      return
    }

    setIsLoading(true)

    try {
      await forgotPassword({ email: normalizedEmail })
      setSuccess(true)
    } catch {
      setError(t('auth.forgotPasswordFailed'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section className="forgot-password-page">
      <h1>{t('auth.forgotPasswordTitle')}</h1>

      <p>{t('auth.forgotPasswordDescription')}</p>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="email">{t('common.email')}</label>
          <input
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
            disabled={isLoading || success}
          />
        </div>

        {error && <p role="alert">{error}</p>}

        {success && <p role="status">{t('auth.forgotPasswordSuccess')}</p>}

        {!success && (
          <button type="submit" disabled={isLoading}>
            {isLoading ? t('auth.sendingResetLink') : t('auth.sendResetLink')}
          </button>
        )}
      </form>

      <Link to={getLocalizedPath('/login', language)}>
        {t('auth.backToLogin')}
      </Link>
    </section>
  )
}

export default ForgotPasswordPage
