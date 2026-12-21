import { useEffect, useState } from 'react'
import CandidateCvUpload from '../features/candidate/CandidateCvUpload'
import { useAuth } from '../features/auth/useAuth'
import { getCandidateProfile } from '../features/candidate/candidate.api'
import { ApiError } from '../services/api/apiError'
import type { CandidateProfile } from '../types/candidate'
import { useTranslation } from '../i18n/useTranslation'
import ErrorState from '../components/feedback/ErrorState'
import LoadingState from '../components/feedback/LoadingState'

function CandidateMyCvPage() {
  const { user } = useAuth()
  const isDemo = user?.isDemo === true
  const { t } = useTranslation()

  const [candidateProfile, setCandidateProfile] =
    useState<CandidateProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    if (!user || user.role !== 'CANDIDATE') {
      return
    }

    let cancelled = false

    async function loadCandidateProfile() {
      setLoading(true)
      setError(null)

      try {
        const profile = await getCandidateProfile()

        if (!cancelled) {
          setCandidateProfile(profile)
        }
      } catch (caught) {
        if (!cancelled) {
          if (caught instanceof ApiError && caught.status === 404) {
            setCandidateProfile(null)
            setError(null)
          } else if (
            caught instanceof ApiError &&
            (caught.status === 401 || caught.status === 403)
          ) {
            setError(t('profile.unauthorizedAccess'))
          } else if (caught instanceof ApiError && caught.status === 500) {
            setError(t('profile.serverLoadError'))
          } else if (caught instanceof ApiError && caught.status === 0) {
            setError(t('profile.connectionError'))
          } else {
            setError(t('profile.loadError'))
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadCandidateProfile()

    return () => {
      cancelled = true
    }
  }, [user, retryCount, t])

  return (
    <section className="profile-page">
      <div className="profile-header">
        <div>
          <h1>{t('profile.myCv')}</h1>
        </div>
      </div>

      {loading && <LoadingState message={t('profile.loading')} />}

      {error && !loading && (
        <ErrorState
          title={t('profile.profileUnavailable')}
          message={error}
          onRetry={() => {
            setError(null)
            setRetryCount((current) => current + 1)
          }}
        />
      )}

      {!loading && !error && candidateProfile && (
        <CandidateCvUpload
          candidateProfile={candidateProfile}
          isDemo={isDemo}
          onUploaded={setCandidateProfile}
        />
      )}

      {!loading && !error && !candidateProfile && (
        <p>{t('profile.profileUnavailable')}</p>
      )}
    </section>
  )
}

export default CandidateMyCvPage
