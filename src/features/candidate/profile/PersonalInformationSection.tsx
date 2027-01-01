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
  CandidateGender,
  CandidatePersonalInformationInput,
  CandidateProfile,
} from '../../../types/candidate'
import {
  maxLength,
  notFutureDate,
  optional,
  phoneNumber,
  postalCode,
  validate,
} from '../../../validation/validators'
import type { ValidationError } from '../../../validation/validationTypes'

interface PersonalInformationSectionProps {
  candidateProfile: CandidateProfile | null
  isDemo: boolean
  onUpdated: (profile: CandidateProfile) => void
}

interface PersonalForm {
  phoneNumber: string
  dateOfBirth: string
  address: string
  postalCode: string
  city: string
  country: string
  gender: CandidateGender | ''
}

type PersonalField = 'phoneNumber' | 'dateOfBirth' | 'postalCode'

type PersonalFormErrors = Partial<Record<PersonalField, ValidationError>>

type Translate = ReturnType<typeof useTranslation>['t']

function emptyPersonalForm(): PersonalForm {
  return {
    phoneNumber: '',
    dateOfBirth: '',
    address: '',
    postalCode: '',
    city: '',
    country: '',
    gender: '',
  }
}

function toPersonalForm(profile: CandidateProfile | null): PersonalForm {
  if (!profile) {
    return emptyPersonalForm()
  }

  return {
    phoneNumber: profile.phoneNumber ?? '',
    dateOfBirth: profile.dateOfBirth?.slice(0, 10) ?? '',
    address: profile.address ?? '',
    postalCode: profile.postalCode ?? '',
    city: profile.city ?? '',
    country: profile.country ?? '',
    gender: profile.gender ?? '',
  }
}

function toPersonalInput(
  form: PersonalForm,
): CandidatePersonalInformationInput {
  return {
    phoneNumber: form.phoneNumber.trim() || null,
    dateOfBirth: form.dateOfBirth || null,
    address: form.address.trim() || null,
    postalCode: form.postalCode.trim() || null,
    city: form.city.trim() || null,
    country: form.country.trim() || null,
    gender: form.gender || null,
  }
}

function formatNullable(value: string | null, notSpecified: string) {
  return value || notSpecified
}

function formatDate(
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

function formatGender(gender: CandidateGender | null, t: Translate) {
  switch (gender) {
    case 'MALE':
      return t('profile.genderOptions.male')
    case 'FEMALE':
      return t('profile.genderOptions.female')
    case 'PREFER_NOT_TO_SAY':
      return t('profile.genderOptions.preferNotToSay')
    default:
      return t('common.notSpecified')
  }
}

function getValidationMessage(error: ValidationError, t: Translate) {
  switch (error.code) {
    case 'maxLength':
      return t('profile.validation.maxLength')
    case 'invalidDate':
      return t('profile.validation.invalidDate')
    case 'invalidPhoneNumber':
      return t('profile.validation.invalidPhoneNumber')
    case 'futureDate':
      return t('profile.validation.futureDate')
    default:
      return t('profile.validation.invalidValue')
  }
}

function PersonalInformationSection({
  candidateProfile,
  isDemo,
  onUpdated,
}: PersonalInformationSectionProps) {
  const { language, t } = useTranslation()

  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [form, setForm] = useState<PersonalForm>(() =>
    toPersonalForm(candidateProfile),
  )

  const [errors, setErrors] = useState<PersonalFormErrors>({})

  useEffect(() => {
    if (!editing) {
      setForm(toPersonalForm(candidateProfile))
    }
  }, [candidateProfile, editing])

  function toggleExpanded() {
    if (editing) return

    setExpanded((current) => !current)
  }

  function clearError(field: PersonalField) {
    setErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function startEditing() {
    if (isDemo) return

    setForm(toPersonalForm(candidateProfile))
    setErrors({})
    setError(null)
    setSuccess(null)
    setExpanded(true)
    setEditing(true)
  }

  function cancelEditing() {
    setForm(toPersonalForm(candidateProfile))
    setErrors({})
    setError(null)
    setSuccess(null)
    setEditing(false)
    setExpanded(false)
  }

  function validateForm() {
    const nextErrors: PersonalFormErrors = {}

    const phoneError = validate(form.phoneNumber, [
      optional(phoneNumber),
      maxLength(25),
    ])

    const dateOfBirthError = validate(form.dateOfBirth, [notFutureDate])

    const postalCodeError = validate(form.postalCode, [optional(postalCode)])

    if (phoneError) {
      nextErrors.phoneNumber = phoneError
    }

    if (dateOfBirthError) {
      nextErrors.dateOfBirth = dateOfBirthError
    }

    if (postalCodeError) {
      nextErrors.postalCode = postalCodeError
    }

    setErrors(nextErrors)

    return Object.keys(nextErrors).length === 0
  }

  async function handleSubmit() {
    if (isDemo || !validateForm()) return

    setSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      const personalInput = toPersonalInput(form)

      if (candidateProfile) {
        await updateCandidateProfile(personalInput)
      } else {
        await createCandidateProfile({
          ...personalInput,
          currency: DEFAULT_CURRENCY,
        })
      }

      const refreshedProfile = await getCandidateProfile()

      onUpdated(refreshedProfile)
      setForm(toPersonalForm(refreshedProfile))
      setErrors({})
      setEditing(false)
      setExpanded(false)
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
      aria-labelledby="personal-information-heading"
    >
      <div className="profile-section-header profile-section-header-actions">
        <button
          type="button"
          className="profile-section-toggle"
          aria-expanded={expanded}
          aria-controls="personal-information-content"
          onClick={toggleExpanded}
          disabled={editing}
        >
          <h2 id="personal-information-heading">
            {t('profile.personalInformation')}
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
        <div id="personal-information-content">
          {editing ? (
            <form
              className="profile-form"
              onSubmit={(event) => {
                event.preventDefault()
                void handleSubmit()
              }}
            >
              <div className="profile-form-section">
                <div className="profile-form-row">
                  <label>
                    {t('profile.phoneNumber')}
                    <input
                      type="tel"
                      value={form.phoneNumber}
                      maxLength={25}
                      aria-invalid={Boolean(errors.phoneNumber)}
                      aria-describedby={
                        errors.phoneNumber ? 'personal-phone-error' : undefined
                      }
                      onChange={(event) => {
                        setForm((current) => ({
                          ...current,
                          phoneNumber: event.target.value,
                        }))
                        clearError('phoneNumber')
                      }}
                    />
                    {errors.phoneNumber && (
                      <span
                        id="personal-phone-error"
                        className="profile-field-error"
                      >
                        {getValidationMessage(errors.phoneNumber, t)}
                      </span>
                    )}
                  </label>

                  <label>
                    {t('profile.dateOfBirth')}
                    <input
                      type="date"
                      value={form.dateOfBirth}
                      aria-invalid={Boolean(errors.dateOfBirth)}
                      aria-describedby={
                        errors.dateOfBirth
                          ? 'personal-date-of-birth-error'
                          : undefined
                      }
                      onChange={(event) => {
                        setForm((current) => ({
                          ...current,
                          dateOfBirth: event.target.value,
                        }))
                        clearError('dateOfBirth')
                      }}
                    />
                    {errors.dateOfBirth && (
                      <span
                        id="personal-date-of-birth-error"
                        className="profile-field-error"
                      >
                        {getValidationMessage(errors.dateOfBirth, t)}
                      </span>
                    )}
                  </label>
                </div>

                <label>
                  {t('profile.address')}
                  <input
                    value={form.address}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        address: event.target.value,
                      }))
                    }
                  />
                </label>

                <div className="profile-form-row">
                  <label>
                    {t('profile.postalCode')}
                    <input
                      value={form.postalCode}
                      aria-invalid={Boolean(errors.postalCode)}
                      aria-describedby={
                        errors.postalCode ? 'postal-code-error' : undefined
                      }
                      onChange={(event) => {
                        setForm((current) => ({
                          ...current,
                          postalCode: event.target.value,
                        }))
                        clearError('postalCode')
                      }}
                    />
                    {errors.postalCode && (
                      <span
                        id="postal-code-error"
                        className="profile-field-error"
                      >
                        {getValidationMessage(errors.postalCode, t)}
                      </span>
                    )}
                  </label>

                  <label>
                    {t('profile.city')}
                    <input
                      value={form.city}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          city: event.target.value,
                        }))
                      }
                    />
                  </label>
                </div>

                <div className="profile-form-row">
                  <label>
                    {t('profile.country')}
                    <input
                      value={form.country}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          country: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    {t('profile.gender')}
                    <select
                      value={form.gender}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          gender: event.target.value as CandidateGender | '',
                        }))
                      }
                    >
                      <option value="">{t('common.notSpecified')}</option>
                      <option value="MALE">
                        {t('profile.genderOptions.male')}
                      </option>
                      <option value="FEMALE">
                        {t('profile.genderOptions.female')}
                      </option>
                      <option value="PREFER_NOT_TO_SAY">
                        {t('profile.genderOptions.preferNotToSay')}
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
                <dt>{t('profile.phoneNumber')}</dt>
                <dd>
                  {formatNullable(
                    candidateProfile?.phoneNumber ?? null,
                    t('common.notSpecified'),
                  )}
                </dd>
              </div>

              <div>
                <dt>{t('profile.dateOfBirth')}</dt>
                <dd>
                  {formatDate(
                    candidateProfile?.dateOfBirth ?? null,
                    language,
                    t('common.notSpecified'),
                  )}
                </dd>
              </div>

              <div>
                <dt>{t('profile.address')}</dt>
                <dd>
                  {formatNullable(
                    candidateProfile?.address ?? null,
                    t('common.notSpecified'),
                  )}
                </dd>
              </div>

              <div>
                <dt>{t('profile.postalCode')}</dt>
                <dd>
                  {formatNullable(
                    candidateProfile?.postalCode ?? null,
                    t('common.notSpecified'),
                  )}
                </dd>
              </div>

              <div>
                <dt>{t('profile.city')}</dt>
                <dd>
                  {formatNullable(
                    candidateProfile?.city ?? null,
                    t('common.notSpecified'),
                  )}
                </dd>
              </div>

              <div>
                <dt>{t('profile.country')}</dt>
                <dd>
                  {formatNullable(
                    candidateProfile?.country ?? null,
                    t('common.notSpecified'),
                  )}
                </dd>
              </div>

              <div>
                <dt>{t('profile.gender')}</dt>
                <dd>{formatGender(candidateProfile?.gender ?? null, t)}</dd>
              </div>
            </dl>
          )}
        </div>
      )}
    </section>
  )
}

export default PersonalInformationSection
