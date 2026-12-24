import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { resetPassword } from '../features/auth/auth.api'
import { getLanguageFromPath, getLocalizedPath } from '../i18n/routing'
import { useTranslation } from '../i18n/useTranslation'
import './ResetPasswordPage.css'

function ResetPasswordPage() {
  const { t } = useTranslation()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const language = getLanguageFromPath(location.pathname)
  const token = searchParams.get('token')?.trim() ?? ''

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!token) {
      setError(t('auth.resetPasswordInvalidToken'))
      return
    }

    if (password.length < 8) {
      setError(t('auth.passwordMinLength'))
      return
    }

    if (password !== confirmPassword) {
      setError(t('auth.passwordsDoNotMatch'))
      return
    }

    setIsLoading(true)

    try {
      await resetPassword({
        token,
        newPassword: password,
      })

      setSuccess(true)
    } catch {
      setError(t('auth.resetPasswordFailed'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section className="reset-password-page">
      <h1>{t('auth.resetPasswordTitle')}</h1>

      {success ? (
        <>
          <p role="status">{t('auth.resetPasswordSuccess')}</p>
          <Link to={getLocalizedPath('/login', language)}>
            {t('auth.backToLogin')}
          </Link>
        </>
      ) : (
        <>
          <p>{t('auth.resetPasswordDescription')}</p>

          {!token ? (
            <p role="alert">{t('auth.resetPasswordInvalidToken')}</p>
          ) : (
            <form onSubmit={handleSubmit}>
              <div>
                <label htmlFor="password">{t('auth.password')}</label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  disabled={isLoading}
                />
              </div>

              <div>
                <label htmlFor="confirmPassword">
                  {t('auth.confirmPassword')}
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  disabled={isLoading}
                />
              </div>

              {error && <p role="alert">{error}</p>}

              <button type="submit" disabled={isLoading}>
                {isLoading
                  ? t('auth.resettingPassword')
                  : t('auth.resetPasswordSubmit')}
              </button>
            </form>
          )}

          <Link to={getLocalizedPath('/login', language)}>
            {t('auth.backToLogin')}
          </Link>
        </>
      )}
    </section>
  )
}

export default ResetPasswordPage
