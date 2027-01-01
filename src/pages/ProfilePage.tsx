import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorState from '../components/feedback/ErrorState'
import LoadingState from '../components/feedback/LoadingState'
import ProfilePhotoSection from '../features/candidate/profile/ProfilePhotoSection'
import AccountInformationSection from '../features/candidate/profile/AccountInformationSection'
import PersonalInformationSection from '../features/candidate/profile/PersonalInformationSection'
import ProfessionalProfileSection from '../features/candidate/profile/ProfessionalProfileSection'
import EmploymentPreferencesSection from '../features/candidate/profile/EmploymentPreferencesSection'
import { useAuth } from '../features/auth/useAuth'
import { getCandidateProfile } from '../features/candidate/candidate.api'
import {
  getRecruiterProfile,
  updateRecruiterProfile,
} from '../features/recruiter/recruiter.api'
import { useTranslation } from '../i18n/useTranslation'
import { ApiError } from '../services/api/apiError'
import type { CandidateProfile } from '../types/candidate'
import { maxLength, required, validate } from '../validation/validators'
import type { ValidationError } from '../validation/validationTypes'
import './ProfilePage.css'

function formatNullable(value: string | null, notSpecified: string) {
  return value || notSpecified
}

type AccountField = 'firstName' | 'lastName'
type RecruiterField = 'jobTitle'

type AccountFormErrors = Partial<Record<AccountField, ValidationError>>
type RecruiterFormErrors = Partial<Record<RecruiterField, ValidationError>>

type Translate = ReturnType<typeof useTranslation>['t']

function getValidationMessage(error: ValidationError, t: Translate): string {
  switch (error.code) {
    case 'required':
      return t('profile.validation.required')
    case 'minLength':
      return t('profile.validation.minLength')
    case 'maxLength':
      return t('profile.validation.maxLength')
    case 'negativeNumber':
    case 'invalidNumber':
      return t('profile.validation.invalidSalary')
    case 'invalidDate':
      return t('profile.validation.invalidDate')
    case 'salaryRange':
      return t('profile.validation.salaryRange')
    default:
      return t('profile.validation.invalidValue')
  }
}

interface RecruiterProfileFormProps {
  accountForm: {
    firstName: string
    lastName: string
  }
  accountErrors: AccountFormErrors
  recruiterErrors: RecruiterFormErrors
  jobTitle: string
  submitting: boolean
  onAccountChange: (value: { firstName: string; lastName: string }) => void
  onJobTitleChange: (value: string) => void
  onClearAccountError: (field: AccountField) => void
  onClearRecruiterError: (field: RecruiterField) => void
  onSubmit: () => void
  onCancel: () => void
}

function RecruiterProfileForm({
  accountForm,
  accountErrors,
  recruiterErrors,
  jobTitle,
  submitting,
  onAccountChange,
  onJobTitleChange,
  onClearAccountError,
  onClearRecruiterError,
  onSubmit,
  onCancel,
}: RecruiterProfileFormProps) {
  const { t } = useTranslation()

  return (
    <form
      className="profile-form"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <div className="profile-form-section">
        <div>
          <h2>{t('profile.accountInformation')}</h2>
        </div>

        <div className="profile-form-row">
          <label>
            {t('profile.firstName')}
            <input
              value={accountForm.firstName}
              maxLength={100}
              required
              aria-invalid={Boolean(accountErrors.firstName)}
              aria-describedby={
                accountErrors.firstName
                  ? 'recruiter-first-name-error'
                  : undefined
              }
              onChange={(event) => {
                onAccountChange({
                  ...accountForm,
                  firstName: event.target.value,
                })
                onClearAccountError('firstName')
              }}
            />
            {accountErrors.firstName && (
              <span
                id="recruiter-first-name-error"
                className="profile-field-error"
              >
                {getValidationMessage(accountErrors.firstName, t)}
              </span>
            )}
          </label>

          <label>
            {t('profile.lastName')}
            <input
              value={accountForm.lastName}
              maxLength={100}
              required
              aria-invalid={Boolean(accountErrors.lastName)}
              aria-describedby={
                accountErrors.lastName ? 'recruiter-last-name-error' : undefined
              }
              onChange={(event) => {
                onAccountChange({
                  ...accountForm,
                  lastName: event.target.value,
                })
                onClearAccountError('lastName')
              }}
            />
            {accountErrors.lastName && (
              <span
                id="recruiter-last-name-error"
                className="profile-field-error"
              >
                {getValidationMessage(accountErrors.lastName, t)}
              </span>
            )}
          </label>
        </div>
      </div>

      <div className="profile-form-section">
        <div>
          <h2>{t('profile.recruiterInformation')}</h2>
        </div>

        <label>
          {t('profile.jobTitle')}
          <input
            id="recruiter-job-title"
            type="text"
            value={jobTitle}
            maxLength={150}
            required
            aria-invalid={Boolean(recruiterErrors.jobTitle)}
            aria-describedby={
              recruiterErrors.jobTitle ? 'recruiter-job-title-error' : undefined
            }
            onChange={(event) => {
              onJobTitleChange(event.target.value)
              onClearRecruiterError('jobTitle')
            }}
            placeholder={t('profile.jobTitlePlaceholder')}
          />
          {recruiterErrors.jobTitle && (
            <span
              id="recruiter-job-title-error"
              className="profile-field-error"
            >
              {getValidationMessage(recruiterErrors.jobTitle, t)}
            </span>
          )}
        </label>
      </div>

      <div className="profile-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? t('common.saving') : t('profile.saveProfile')}
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
          disabled={submitting}
        >
          {t('common.cancel')}
        </button>
      </div>
    </form>
  )
}

function ProfilePage() {
  const { user, updateUser } = useAuth()
  const isDemo = user?.isDemo === true
  const { t } = useTranslation()

  const [candidateProfile, setCandidateProfile] =
    useState<CandidateProfile | null>(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  const [editingProfile, setEditingProfile] = useState(false)
  const [profileSubmitting, setProfileSubmitting] = useState(false)

  const [accountForm, setAccountForm] = useState({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
  })

  const [jobTitle, setJobTitle] = useState('')
  const [recruiterLoading, setRecruiterLoading] = useState(false)
  const [recruiterError, setRecruiterError] = useState<string | null>(null)
  const [recruiterRetryCount, setRecruiterRetryCount] = useState(0)

  const [accountErrors, setAccountErrors] = useState<AccountFormErrors>({})
  const [recruiterErrors, setRecruiterErrors] = useState<RecruiterFormErrors>(
    {},
  )

  const isCandidate = user?.role === 'CANDIDATE'
  const isRecruiter = user?.role === 'RECRUITER'

  useEffect(() => {
    setAccountForm({
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
    })
  }, [user])

  useEffect(() => {
    if (!isCandidate) {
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
  }, [isCandidate, retryCount, t])

  useEffect(() => {
    if (!isRecruiter) {
      return
    }

    let cancelled = false

    async function loadRecruiterProfile() {
      setRecruiterLoading(true)
      setRecruiterError(null)

      try {
        const profile = await getRecruiterProfile()

        if (!cancelled) {
          setJobTitle(profile.jobTitle ?? '')
        }
      } catch {
        if (!cancelled) {
          setRecruiterError(t('profile.recruiterLoadError'))
        }
      } finally {
        if (!cancelled) {
          setRecruiterLoading(false)
        }
      }
    }

    void loadRecruiterProfile()

    return () => {
      cancelled = true
    }
  }, [isRecruiter, recruiterRetryCount, t])

  function clearAccountError(field: AccountField) {
    setAccountErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function clearRecruiterError(field: RecruiterField) {
    setRecruiterErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function validateAccountForm(): boolean {
    const nextErrors: AccountFormErrors = {}

    const firstNameError = validate(accountForm.firstName, [
      required,
      maxLength(100),
    ])

    const lastNameError = validate(accountForm.lastName, [
      required,
      maxLength(100),
    ])

    if (firstNameError) {
      nextErrors.firstName = firstNameError
    }

    if (lastNameError) {
      nextErrors.lastName = lastNameError
    }

    setAccountErrors(nextErrors)

    return Object.keys(nextErrors).length === 0
  }

  function validateRecruiterForm(): boolean {
    const nextErrors: RecruiterFormErrors = {}

    const jobTitleError = validate(jobTitle, [required, maxLength(150)])

    if (jobTitleError) {
      nextErrors.jobTitle = jobTitleError
    }

    setRecruiterErrors(nextErrors)

    return Object.keys(nextErrors).length === 0
  }

  async function handleRecruiterSubmit() {
    if (isDemo) return

    const accountIsValid = validateAccountForm()
    const recruiterIsValid = validateRecruiterForm()

    if (!accountIsValid || !recruiterIsValid) {
      return
    }

    setProfileSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      await updateUser(
        accountForm.firstName.trim(),
        accountForm.lastName.trim(),
      )
    } catch (caught) {
      if (
        caught instanceof ApiError &&
        (caught.status === 401 || caught.status === 403)
      ) {
        setError(t('profile.unauthorizedModify'))
      } else if (caught instanceof ApiError && caught.status === 400) {
        setError(t('profile.invalidAccountInformation'))
      } else {
        setError(t('profile.accountUpdateError'))
      }

      setProfileSubmitting(false)
      return
    }

    try {
      const profile = await updateRecruiterProfile({
        jobTitle: jobTitle.trim(),
      })

      setJobTitle(profile.jobTitle ?? '')
    } catch (caught) {
      if (
        caught instanceof ApiError &&
        (caught.status === 401 || caught.status === 403)
      ) {
        setError(t('profile.unauthorizedModify'))
      } else if (caught instanceof ApiError && caught.status === 400) {
        setError(t('profile.invalidAccountInformation'))
      } else {
        setError(t('profile.recruiterUpdateError'))
      }

      setProfileSubmitting(false)
      return
    }

    setEditingProfile(false)
    setAccountErrors({})
    setRecruiterErrors({})
    setSuccess(t('profile.profileUpdated'))
    setProfileSubmitting(false)
  }

  function startRecruiterEditing() {
    if (isDemo) return

    setAccountForm({
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
    })

    setAccountErrors({})
    setRecruiterErrors({})
    setError(null)
    setSuccess(null)
    setEditingProfile(true)
  }

  function cancelRecruiterEditing() {
    setAccountForm({
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
    })

    setAccountErrors({})
    setRecruiterErrors({})
    setError(null)
    setSuccess(null)
    setEditingProfile(false)
  }

  return (
    <section className="profile-page">
      <div className="profile-header">
        <div>
          <h1>{t('profile.title')}</h1>
        </div>
      </div>

      {success && <p role="status">{success}</p>}
      {error && !isCandidate && <p role="alert">{error}</p>}

      {isRecruiter && (
        <section className="profile-section" aria-labelledby="account-heading">
          <div className="profile-section-header">
            <div>
              <h2 id="account-heading">{t('profile.accountInformation')}</h2>
            </div>

            {!recruiterLoading &&
              !recruiterError &&
              (isDemo ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled
                  title={t('demo.profileEditDisabled')}
                >
                  {t('profile.editProfile')}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={startRecruiterEditing}
                >
                  {t('profile.editProfile')}
                </button>
              ))}
          </div>

          {recruiterLoading && (
            <LoadingState message={t('profile.recruiterLoading')} />
          )}

          {recruiterError && !recruiterLoading && (
            <ErrorState
              title={t('profile.recruiterUnavailable')}
              message={recruiterError}
              onRetry={() => {
                setRecruiterError(null)
                setRecruiterRetryCount((current) => current + 1)
              }}
            />
          )}

          {editingProfile &&
            !isDemo &&
            !recruiterLoading &&
            !recruiterError && (
              <RecruiterProfileForm
                accountForm={accountForm}
                accountErrors={accountErrors}
                recruiterErrors={recruiterErrors}
                jobTitle={jobTitle}
                submitting={profileSubmitting}
                onAccountChange={setAccountForm}
                onJobTitleChange={setJobTitle}
                onClearAccountError={clearAccountError}
                onClearRecruiterError={clearRecruiterError}
                onSubmit={() => void handleRecruiterSubmit()}
                onCancel={cancelRecruiterEditing}
              />
            )}

          {!editingProfile && !recruiterLoading && !recruiterError && (
            <>
              <dl className="profile-details">
                <div>
                  <dt>{t('profile.firstName')}</dt>
                  <dd>{user?.firstName}</dd>
                </div>

                <div>
                  <dt>{t('profile.lastName')}</dt>
                  <dd>{user?.lastName}</dd>
                </div>

                <div>
                  <dt>{t('common.email')}</dt>
                  <dd>{user?.email}</dd>
                </div>

                <div>
                  <dt>{t('common.role')}</dt>
                  <dd>{user?.role}</dd>
                </div>

                <div>
                  <dt>{t('common.status')}</dt>
                  <dd>{user?.status}</dd>
                </div>
              </dl>

              <div className="profile-subsection">
                <div>
                  <h2>{t('profile.recruiterInformation')}</h2>
                </div>

                <dl className="profile-details">
                  <div>
                    <dt>{t('profile.jobTitle')}</dt>
                    <dd>
                      {formatNullable(
                        jobTitle || null,
                        t('common.notSpecified'),
                      )}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="profile-subsection">
                <div>
                  <h2>{t('dashboard.recruiter.manageCompany')}</h2>
                </div>

                <Link to="/recruiter/company" className="btn btn-secondary">
                  {t('dashboard.recruiter.manageCompany')}
                </Link>
              </div>
            </>
          )}
        </section>
      )}

      {isCandidate && (
        <>
          {loading && (
            <section className="profile-section">
              <LoadingState message={t('profile.loading')} />
            </section>
          )}

          {error && !loading && (
            <section className="profile-section">
              <ErrorState
                title={t('profile.profileUnavailable')}
                message={error}
                onRetry={() => {
                  setError(null)
                  setRetryCount((current) => current + 1)
                }}
              />
            </section>
          )}

          {!loading && !error && (
            <>
              {candidateProfile && (
                <ProfilePhotoSection
                  candidateProfile={candidateProfile}
                  isDemo={isDemo}
                  onUpdated={setCandidateProfile}
                />
              )}
              <AccountInformationSection isDemo={isDemo} />
              <PersonalInformationSection
                candidateProfile={candidateProfile}
                isDemo={isDemo}
                onUpdated={setCandidateProfile}
              />

              <ProfessionalProfileSection />

              <EmploymentPreferencesSection
                candidateProfile={candidateProfile}
                isDemo={isDemo}
                onUpdated={setCandidateProfile}
              />
            </>
          )}
        </>
      )}

      {!isCandidate && !isRecruiter && (
        <section className="profile-section">
          <h2>{t('profile.accountInformation')}</h2>

          <dl className="profile-details">
            <div>
              <dt>{t('profile.firstName')}</dt>
              <dd>{user?.firstName}</dd>
            </div>

            <div>
              <dt>{t('profile.lastName')}</dt>
              <dd>{user?.lastName}</dd>
            </div>

            <div>
              <dt>{t('common.email')}</dt>
              <dd>{user?.email}</dd>
            </div>

            <div>
              <dt>{t('common.role')}</dt>
              <dd>{user?.role}</dd>
            </div>

            <div>
              <dt>{t('common.status')}</dt>
              <dd>{user?.status}</dd>
            </div>
          </dl>
        </section>
      )}
    </section>
  )
}

export default ProfilePage
