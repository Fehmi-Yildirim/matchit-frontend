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
  EmploymentSituation,
  WorkingHoursType,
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
  employmentSituation: EmploymentSituation | ''
  minimumHoursPerWeek: string
  maximumHoursPerWeek: string
  workingHoursType: WorkingHoursType | ''
  availableForWork: boolean
  drivingLicenseCategories: string[]
}

const DRIVING_LICENSE_CATEGORIES = [
  'AM',
  'A1',
  'A2',
  'A',
  'B',
  'BE',
  'C1',
  'C1E',
  'C',
  'CE',
  'D1',
  'D1E',
  'D',
  'DE',
  'T',
]

function emptyEmploymentPreferencesForm(): EmploymentPreferencesForm {
  return {
    salaryMin: '',
    salaryMax: '',
    currency: DEFAULT_CURRENCY,
    availabilityDate: '',
    remotePreference: '',
    employmentSituation: '',
    minimumHoursPerWeek: '',
    maximumHoursPerWeek: '',
    workingHoursType: '',
    availableForWork: false,
    drivingLicenseCategories: [],
  }
}

function toEmploymentPreferencesForm(
  profile: CandidateProfile | null,
): EmploymentPreferencesForm {
  if (!profile) return emptyEmploymentPreferencesForm()

  return {
    salaryMin: profile.salaryMin ?? '',
    salaryMax: profile.salaryMax ?? '',
    currency: profile.currency ?? DEFAULT_CURRENCY,
    availabilityDate: profile.availabilityDate?.slice(0, 10) ?? '',
    remotePreference: profile.remotePreference ?? '',
    employmentSituation: profile.employmentSituation ?? '',
    minimumHoursPerWeek: profile.minimumHoursPerWeek?.toString() ?? '',
    maximumHoursPerWeek: profile.maximumHoursPerWeek?.toString() ?? '',
    workingHoursType: profile.workingHoursType ?? '',
    availableForWork: profile.availableForWork ?? false,
    drivingLicenseCategories: profile.drivingLicenseCategories ?? [],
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
    employmentSituation: form.employmentSituation || null,
    minimumHoursPerWeek: form.minimumHoursPerWeek.trim()
      ? Number(form.minimumHoursPerWeek)
      : null,
    maximumHoursPerWeek: form.maximumHoursPerWeek.trim()
      ? Number(form.maximumHoursPerWeek)
      : null,
    workingHoursType: form.workingHoursType || null,
    availableForWork: form.availableForWork,
    drivingLicenseCategories: form.drivingLicenseCategories,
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

  function toggleDrivingLicense(category: string) {
    setForm((current) => ({
      ...current,
      drivingLicenseCategories: current.drivingLicenseCategories.includes(
        category,
      )
        ? current.drivingLicenseCategories.filter((item) => item !== category)
        : [...current.drivingLicenseCategories, category],
    }))
  }

  async function handleSubmit() {
    if (isDemo) return

    const minimumHours = form.minimumHoursPerWeek.trim()
      ? Number(form.minimumHoursPerWeek)
      : null

    const maximumHours = form.maximumHoursPerWeek.trim()
      ? Number(form.maximumHoursPerWeek)
      : null

    if (
      (minimumHours !== null &&
        (!Number.isInteger(minimumHours) ||
          minimumHours < 0 ||
          minimumHours > 168)) ||
      (maximumHours !== null &&
        (!Number.isInteger(maximumHours) ||
          maximumHours < 0 ||
          maximumHours > 168)) ||
      (minimumHours !== null &&
        maximumHours !== null &&
        minimumHours > maximumHours)
    ) {
      setError(t('profile.invalidInformation'))
      return
    }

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

  const notSpecified = t('common.notSpecified')

  const employmentSituationLabels: Record<EmploymentSituation, string> = {
    EMPLOYED: t('profile.employmentSituationEmployed'),
    JOB_SEEKER: t('profile.employmentSituationJobSeeker'),
    STUDENT: t('profile.employmentSituationStudent'),
    SELF_EMPLOYED: t('profile.employmentSituationSelfEmployed'),
    OTHER: t('profile.employmentSituationOther'),
  }

  const workingHoursTypeLabels: Record<WorkingHoursType, string> = {
    OFFICE_HOURS: t('profile.workingHoursOfficeHours'),
    VARIABLE_SHIFTS: t('profile.workingHoursVariableShifts'),
  }

  const remotePreferenceLabels: Record<string, string> = {
    ONSITE: t('profile.remotePreferenceOnsite'),
    HYBRID: t('profile.remotePreferenceHybrid'),
    REMOTE: t('profile.remotePreferenceRemote'),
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
                      <option value="">{notSpecified}</option>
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

                <div className="profile-form-row">
                  <label>
                    {t('profile.employmentSituation')}
                    <select
                      value={form.employmentSituation}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          employmentSituation: event.target.value as
                            EmploymentSituation | '',
                        }))
                      }
                    >
                      <option value="">{notSpecified}</option>
                      <option value="EMPLOYED">
                        {t('profile.employmentSituationEmployed')}
                      </option>
                      <option value="JOB_SEEKER">
                        {t('profile.employmentSituationJobSeeker')}
                      </option>
                      <option value="STUDENT">
                        {t('profile.employmentSituationStudent')}
                      </option>
                      <option value="SELF_EMPLOYED">
                        {t('profile.employmentSituationSelfEmployed')}
                      </option>
                      <option value="OTHER">
                        {t('profile.employmentSituationOther')}
                      </option>
                    </select>
                  </label>

                  <label>
                    {t('profile.workingHoursType')}
                    <select
                      value={form.workingHoursType}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          workingHoursType: event.target.value as
                            WorkingHoursType | '',
                        }))
                      }
                    >
                      <option value="">{notSpecified}</option>
                      <option value="OFFICE_HOURS">
                        {t('profile.workingHoursOfficeHours')}
                      </option>
                      <option value="VARIABLE_SHIFTS">
                        {t('profile.workingHoursVariableShifts')}
                      </option>
                    </select>
                  </label>
                </div>

                <div className="profile-form-row">
                  <label>
                    {t('profile.minimumHoursPerWeek')}
                    <input
                      type="number"
                      min="0"
                      max="168"
                      step="1"
                      value={form.minimumHoursPerWeek}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          minimumHoursPerWeek: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    {t('profile.maximumHoursPerWeek')}
                    <input
                      type="number"
                      min="0"
                      max="168"
                      step="1"
                      value={form.maximumHoursPerWeek}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          maximumHoursPerWeek: event.target.value,
                        }))
                      }
                    />
                  </label>
                </div>

                <label className="profile-checkbox-label">
                  <input
                    type="checkbox"
                    checked={form.availableForWork}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        availableForWork: event.target.checked,
                      }))
                    }
                  />
                  {t('profile.availableForWork')}
                </label>

                <fieldset className="profile-form-fieldset">
                  <legend>{t('profile.drivingLicenseCategories')}</legend>

                  <div className="profile-checkbox-grid">
                    {DRIVING_LICENSE_CATEGORIES.map((category) => (
                      <label key={category} className="profile-checkbox-label">
                        <input
                          type="checkbox"
                          checked={form.drivingLicenseCategories.includes(
                            category,
                          )}
                          onChange={() => toggleDrivingLicense(category)}
                        />
                        {category}
                      </label>
                    ))}
                  </div>
                </fieldset>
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
                    notSpecified,
                  )}
                </dd>
              </div>

              <div>
                <dt>{t('profile.salaryMax')}</dt>
                <dd>
                  {formatSalary(
                    candidateProfile?.salaryMax ?? null,
                    candidateProfile?.currency ?? DEFAULT_CURRENCY,
                    notSpecified,
                  )}
                </dd>
              </div>

              <div>
                <dt>{t('profile.currency')}</dt>
                <dd>{candidateProfile?.currency || notSpecified}</dd>
              </div>

              <div>
                <dt>{t('profile.availabilityDate')}</dt>
                <dd>
                  {formatAvailabilityDate(
                    candidateProfile?.availabilityDate ?? null,
                    language,
                    notSpecified,
                  )}
                </dd>
              </div>

              <div>
                <dt>{t('profile.remotePreference')}</dt>
                <dd>
                  {candidateProfile?.remotePreference
                    ? (remotePreferenceLabels[
                        candidateProfile.remotePreference
                      ] ?? notSpecified)
                    : notSpecified}
                </dd>
              </div>

              <div>
                <dt>{t('profile.employmentSituation')}</dt>
                <dd>
                  {candidateProfile?.employmentSituation
                    ? employmentSituationLabels[
                        candidateProfile.employmentSituation
                      ]
                    : notSpecified}
                </dd>
              </div>

              <div>
                <dt>{t('profile.workingHoursType')}</dt>
                <dd>
                  {candidateProfile?.workingHoursType
                    ? workingHoursTypeLabels[candidateProfile.workingHoursType]
                    : notSpecified}
                </dd>
              </div>

              <div>
                <dt>{t('profile.minimumHoursPerWeek')}</dt>
                <dd>{candidateProfile?.minimumHoursPerWeek ?? notSpecified}</dd>
              </div>

              <div>
                <dt>{t('profile.maximumHoursPerWeek')}</dt>
                <dd>{candidateProfile?.maximumHoursPerWeek ?? notSpecified}</dd>
              </div>

              <div>
                <dt>{t('profile.availableForWork')}</dt>
                <dd>
                  {candidateProfile?.availableForWork
                    ? t('profile.yes')
                    : t('profile.no')}
                </dd>
              </div>

              <div>
                <dt>{t('profile.drivingLicenseCategories')}</dt>
                <dd>
                  {candidateProfile?.drivingLicenseCategories?.length
                    ? candidateProfile.drivingLicenseCategories.join(', ')
                    : notSpecified}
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
