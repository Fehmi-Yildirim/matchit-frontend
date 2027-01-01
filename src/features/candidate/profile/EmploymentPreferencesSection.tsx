import { useEffect, useState } from 'react'
import {
  createCandidateProfile,
  getCandidateProfile,
  updateCandidateProfile,
} from '../candidate.api'
import { useTranslation } from '../../../i18n/useTranslation'
import { ApiError } from '../../../services/api/apiError'
import { DEFAULT_CURRENCY } from '../../../config/app'
import type {
  CandidateProfile,
  CandidateProfileInput,
} from '../../../types/candidate'

interface EmploymentPreferencesSectionProps {
  candidateProfile: CandidateProfile | null
  isDemo: boolean
  onUpdated: (profile: CandidateProfile) => void
}

interface EmploymentPreferencesForm {
  salaryMin: string
  salaryMax: string
  currency: string
  availabilityDate: string
  remotePreference: string
}

function emptyEmploymentPreferencesForm(): EmploymentPreferencesForm {
  return {
    salaryMin: '',
    salaryMax: '',
    currency: DEFAULT_CURRENCY,
    availabilityDate: '',
    remotePreference: '',
  }
}

function toEmploymentPreferencesForm(
  profile: CandidateProfile | null,
): EmploymentPreferencesForm {
  if (!profile) {
    return emptyEmploymentPreferencesForm()
  }

  return {
    salaryMin: profile.salaryMin ?? '',
    salaryMax: profile.salaryMax ?? '',
    currency: profile.currency ?? DEFAULT_CURRENCY,
    availabilityDate: profile.availabilityDate?.slice(0, 10) ?? '',
    remotePreference: profile.remotePreference ?? '',
  }
}

function toEmploymentPreferencesInput(
  form: EmploymentPreferencesForm,
): CandidateProfileInput {
  return {
    salaryMin: form.salaryMin.trim() ? Number(form.salaryMin) : undefined,
    salaryMax: form.salaryMax.trim() ? Number(form.salaryMax) : undefined,
    currency: form.currency,
    availabilityDate: form.availabilityDate || null,
    remotePreference: form.remotePreference || undefined,
  }
}

function formatSalary(
  amount: string | null,
  currency: string | null,
  notSpecified: string,
) {
  if (amount === null || amount === '') return notSpecified

  const numericAmount = Number(amount)

  if (!Number.isFinite(numericAmount)) return notSpecified

  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency || DEFAULT_CURRENCY,
      maximumFractionDigits: 0,
    }).format(numericAmount)
  } catch {
    return `${numericAmount} ${currency || DEFAULT_CURRENCY}`
  }
}

function formatAvailabilityDate(
  value: string | null,
  language: string,
  notSpecified: string,
) {
  if (!value) return notSpecified

  const locale = language === 'nl' ? 'nl-NL' : 'en-GB'

  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value))
}

function EmploymentPreferencesSection({
  candidateProfile,
  isDemo,
  onUpdated,
}: EmploymentPreferencesSectionProps) {
  const { language, t } = useTranslation()

  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [form, setForm] = useState<EmploymentPreferencesForm>(() =>
    toEmploymentPreferencesForm(candidateProfile),
  )

  useEffect(() => {
    if (!editing) {
      setForm(toEmploymentPreferencesForm(candidateProfile))
    }
  }, [candidateProfile, editing])

  function toggleExpanded() {
    if (editing) return

    setExpanded((current) => !current)
  }

  function startEditing() {
    if (isDemo) return

    setForm(toEmploymentPreferencesForm(candidateProfile))
    setError(null)
    setSuccess(null)
    setExpanded(true)
    setEditing(true)
  }

  function cancelEditing() {
    setForm(toEmploymentPreferencesForm(candidateProfile))
    setError(null)
    setSuccess(null)
    setEditing(false)
    setExpanded(false)
  }

  async function handleSubmit() {
    if (isDemo) return

    setSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      const preferencesInput = toEmploymentPreferencesInput(form)

      if (candidateProfile) {
        await updateCandidateProfile(preferencesInput)
      } else {
        await createCandidateProfile(preferencesInput)
      }

      const refreshedProfile = await getCandidateProfile()

      onUpdated(refreshedProfile)
      setForm(toEmploymentPreferencesForm(refreshedProfile))
      setEditing(false)
      setExpanded(true)
      setSuccess(t('profile.profileUpdated'))
    } catch (caught) {
      if (
        caught instanceof ApiError &&
        (caught.status === 401 || caught.status === 403)
      ) {
        setError(t('profile.unauthorizedModify'))
      } else if (caught instanceof ApiError && caught.status === 400) {
        setError(t('profile.invalidInformation'))
      } else if (caught instanceof ApiError && caught.status === 409) {
        setError(t('profile.profileAlreadyExists'))
      } else if (caught instanceof ApiError && caught.status === 500) {
        setError(t('profile.serverError'))
      } else if (caught instanceof ApiError && caught.status === 0) {
        setError(t('profile.connectionError'))
      } else {
        setError(t('profile.accountUpdateError'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section
      className="profile-section"
      aria-labelledby="employment-preferences-heading"
    >
      <div className="profile-section-header profile-section-header-actions">
        <button
          type="button"
          className="profile-section-toggle"
          aria-expanded={expanded}
          aria-controls="employment-preferences-content"
          onClick={toggleExpanded}
          disabled={editing}
        >
          <h2 id="employment-preferences-heading">
            {t('profile.employmentPreferences')}
          </h2>

          <span
            className={`profile-section-chevron${expanded ? ' is-open' : ''}`}
            aria-hidden="true"
          />
        </button>

        {!editing &&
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
              onClick={startEditing}
            >
              {t('profile.editProfile')}
            </button>
          ))}
      </div>

      {success && <p role="status">{success}</p>}
      {error && <p role="alert">{error}</p>}

      {expanded && (
        <div id="employment-preferences-content">
          {editing ? (
            <form
              className="profile-form"
              onSubmit={(event) => {
                event.preventDefault()
                void handleSubmit()
              }}
            >
              <div className="profile-form-section">
                <div className="profile-form-row employment-preferences-salary-row">
                  <label>
                    {t('profile.currency')}
                    <select
                      value={form.currency}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          currency: event.target.value,
                        }))
                      }
                    >
                      <option value="EUR">EUR</option>
                      <option value="USD">USD</option>
                      <option value="GBP">GBP</option>
                    </select>
                  </label>

                  <label>
                    {t('profile.salaryMin')}
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.salaryMin}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          salaryMin: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    {t('profile.salaryMax')}
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.salaryMax}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          salaryMax: event.target.value,
                        }))
                      }
                    />
                  </label>
                </div>

                <div className="profile-form-row">
                  <label>
                    {t('profile.availabilityDate')}
                    <input
                      type="date"
                      value={form.availabilityDate}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          availabilityDate: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    {t('profile.remotePreference')}
                    <select
                      value={form.remotePreference}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          remotePreference: event.target.value,
                        }))
                      }
                    >
                      <option value="">{t('common.notSpecified')}</option>
                      <option value="ONSITE">
                        {t('profile.remotePreferenceOnsite')}
                      </option>
                      <option value="HYBRID">
                        {t('profile.remotePreferenceHybrid')}
                      </option>
                      <option value="REMOTE">
                        {t('profile.remotePreferenceRemote')}
                      </option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="profile-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? t('common.saving') : t('profile.saveProfile')}
                </button>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={cancelEditing}
                  disabled={submitting}
                >
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          ) : (
            <dl className="profile-details">
              <div>
                <dt>{t('profile.salaryMin')}</dt>
                <dd>
                  {formatSalary(
                    candidateProfile?.salaryMin ?? null,
                    candidateProfile?.currency ?? DEFAULT_CURRENCY,
                    t('common.notSpecified'),
                  )}
                </dd>
              </div>

              <div>
                <dt>{t('profile.salaryMax')}</dt>
                <dd>
                  {formatSalary(
                    candidateProfile?.salaryMax ?? null,
                    candidateProfile?.currency ?? DEFAULT_CURRENCY,
                    t('common.notSpecified'),
                  )}
                </dd>
              </div>

              <div>
                <dt>{t('profile.currency')}</dt>
                <dd>
                  {candidateProfile?.currency || t('common.notSpecified')}
                </dd>
              </div>

              <div>
                <dt>{t('profile.availabilityDate')}</dt>
                <dd>
                  {formatAvailabilityDate(
                    candidateProfile?.availabilityDate ?? null,
                    language,
                    t('common.notSpecified'),
                  )}
                </dd>
              </div>

              <div>
                <dt>{t('profile.remotePreference')}</dt>
                <dd>
                  {candidateProfile?.remotePreference
                    ? t(
                        `profile.remotePreference${
                          candidateProfile.remotePreference === 'ONSITE'
                            ? 'Onsite'
                            : candidateProfile.remotePreference === 'HYBRID'
                              ? 'Hybrid'
                              : candidateProfile.remotePreference === 'REMOTE'
                                ? 'Remote'
                                : ''
                        }`,
                      )
                    : t('common.notSpecified')}
                </dd>
              </div>
            </dl>
          )}
        </div>
      )}
    </section>
  )
}

export default EmploymentPreferencesSection
