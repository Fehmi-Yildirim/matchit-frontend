import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  UserRound,
  Search,
  FileText,
  UsersRound,
} from 'lucide-react';
import { useAuth } from '../features/auth/useAuth'
import type { DemoLoginRole } from '../types/auth'
import { useTranslation } from '../i18n/useTranslation'
import { getLocalizedPath } from '../i18n/routing'
import './LandingPage.css'

function LandingPage() {
  const { t, language } = useTranslation()
  const { isAuthenticated, demoLogin } = useAuth()
  const navigate = useNavigate()

  const [loadingRole, setLoadingRole] = useState<DemoLoginRole | null>(null)
  const [demoLoginError, setDemoLoginError] = useState(false)

  const handleDemoLogin = async (role: DemoLoginRole) => {
    setLoadingRole(role)
    setDemoLoginError(false)

    try {
      await demoLogin(role)
      navigate(role === 'CANDIDATE' ? '/jobs' : '/dashboard')
    } catch {
      setDemoLoginError(true)
    } finally {
      setLoadingRole(null)
    }
  }

  return (
    <div className="landing-page">
      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="landing-hero-content">

          <div className="landing-demo-badge">
            <span aria-hidden="true">🚧</span>
            <strong>LIVE DEMO</strong>
          </div>

          <span className="landing-eyebrow">
            {t('landing.eyebrow')}
          </span>

          <h1 id="landing-title">{t('landing.title')}</h1>

          <h2>{t('landing.subtitle')}</h2>

          <p className="landing-hero-description">
            {t('landing.description')}
          </p>

          <div className="landing-actions">
            {isAuthenticated ? (
              <Link to="/dashboard" className="landing-primary-button">
                {t('landing.goToDashboard')}
              </Link>
            ) : (
              <>
                <Link
                  to={getLocalizedPath('/register', language)}
                  className="landing-primary-button"
                >
                  {t('landing.getStarted')}
                  <span aria-hidden="true"> →</span>
                </Link>

                <Link to="/login" className="landing-secondary-button">
                  {t('common.login')}
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section
        className="landing-audience"
        aria-label="MatchIT audiences"
      >
        <article className="landing-card">
          <span className="landing-card-label">
            {t('landing.candidates.label')}
          </span>

          <h2>{t('landing.candidates.title')}</h2>

          <p>{t('landing.candidates.description')}</p>

          {!isAuthenticated && (
            <div className="landing-card-actions">
              <Link to={getLocalizedPath('/register', language)}>
                {t('landing.candidates.createAccount')}
              </Link>

              <span className="landing-flow-arrow" aria-hidden="true">
                ↓
              </span>

              <button
                type="button"
                className="landing-demo-button"
                disabled={loadingRole !== null}
                onClick={() => void handleDemoLogin('CANDIDATE')}
              >
                {loadingRole === 'CANDIDATE'
                  ? t('landing.demoLoading')
                  : t('landing.candidates.demoAccess')}
              </button>
            </div>
          )}
        </article>

        <article className="landing-card">
          <span className="landing-card-label">
            {t('landing.recruiters.label')}
          </span>

          <h2>{t('landing.recruiters.title')}</h2>

          <p>{t('landing.recruiters.description')}</p>

          {!isAuthenticated && (
            <div className="landing-card-actions">
              <Link to={getLocalizedPath('/register', language)}>
                {t('landing.recruiters.getStarted')}
              </Link>

              <span className="landing-flow-arrow" aria-hidden="true">
                ↓
              </span>

              <button
                type="button"
                className="landing-demo-button"
                disabled={loadingRole !== null}
                onClick={() => void handleDemoLogin('RECRUITER')}
              >
                {loadingRole === 'RECRUITER'
                  ? t('landing.demoLoading')
                  : t('landing.recruiters.demoAccess')}
              </button>
            </div>
          )}
        </article>
      </section>

      <section className="landing-features">
        <div className="landing-features-heading">
          <h2>{t('landing.features.title')}</h2>
          <p>{t('landing.features.description')}</p>
        </div>

        <div className="landing-features-grid">
          <article className="landing-feature-card">
            <UserRound className="landing-feature-icon" aria-hidden="true" />
            <h3>{t('landing.features.profiles.title')}</h3>
            <p>{t('landing.features.profiles.description')}</p>
          </article>

          <article className="landing-feature-card">
            <Search className="landing-feature-icon" aria-hidden="true" />
            <h3>{t('landing.features.discovery.title')}</h3>
            <p>{t('landing.features.discovery.description')}</p>
          </article>

          <article className="landing-feature-card">
            <FileText className="landing-feature-icon" aria-hidden="true" />
            <h3>{t('landing.features.applications.title')}</h3>
            <p>{t('landing.features.applications.description')}</p>
          </article>

          <article className="landing-feature-card">
            <UsersRound className="landing-feature-icon" aria-hidden="true" />
            <h3>{t('landing.features.recruitment.title')}</h3>
            <p>{t('landing.features.recruitment.description')}</p>
          </article>
        </div>
      </section>

      <section className="landing-how-it-works">
        <div className="landing-how-heading">
          <h2>{t('landing.howItWorks.title')}</h2>
          <p>{t('landing.howItWorks.description')}</p>
        </div>

        <div className="landing-how-grid">
          <article className="landing-how-card">
            <span className="landing-card-label">
              {t('landing.howItWorks.candidates.label')}
            </span>
            <h3>{t('landing.howItWorks.candidates.title')}</h3>
            <ol className="landing-steps-list">
              <li>{t('landing.howItWorks.candidates.step1')}</li>
              <li>{t('landing.howItWorks.candidates.step2')}</li>
              <li>{t('landing.howItWorks.candidates.step3')}</li>
            </ol>
          </article>

          <article className="landing-how-card">
            <span className="landing-card-label">
              {t('landing.howItWorks.recruiters.label')}
            </span>
            <h3>{t('landing.howItWorks.recruiters.title')}</h3>
            <ol className="landing-steps-list">
              <li>{t('landing.howItWorks.recruiters.step1')}</li>
              <li>{t('landing.howItWorks.recruiters.step2')}</li>
              <li>{t('landing.howItWorks.recruiters.step3')}</li>
            </ol>
          </article>
        </div>
      </section>

      {demoLoginError && (
        <p className="landing-demo-error" role="alert">
          {t('landing.demoLoginError')}
        </p>
      )}


    </div>
  )
}

export default LandingPage
