import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/useAuth'
import { useTranslation } from '../../../i18n/useTranslation'
import { ApiError } from '../../../services/api/apiError'
import { maxLength, required, validate } from '../../../validation/validators'
import type { ValidationError } from '../../../validation/validationTypes'

type AccountField = 'firstName' | 'lastName'
type AccountFormErrors = Partial<Record<AccountField, ValidationError>>

interface AccountInformationSectionProps {
  isDemo: boolean
}

type Translate = ReturnType<typeof useTranslation>['t']

function getValidationMessage(error: ValidationError, t: Translate) {
  switch (error.code) {
    case 'required':
      return t('profile.validation.required')
    case 'maxLength':
      return t('profile.validation.maxLength')
    default:
      return t('profile.validation.invalidValue')
  }
}

function AccountInformationSection({ isDemo }: AccountInformationSectionProps) {
  const { user, updateUser } = useAuth()
  const { t } = useTranslation()

  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [form, setForm] = useState({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
  })

  const [errors, setErrors] = useState<AccountFormErrors>({})

  useEffect(() => {
    if (!editing) {
      setForm({
        firstName: user?.firstName ?? '',
        lastName: user?.lastName ?? '',
      })
    }
  }, [user, editing])

  function toggleExpanded() {
    if (editing) return

    setExpanded((current) => !current)
  }

  function clearError(field: AccountField) {
    setErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function startEditing() {
    if (isDemo) return

    setForm({
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
    })
    setErrors({})
    setError(null)
    setSuccess(null)
    setExpanded(true)
    setEditing(true)
  }

  function cancelEditing() {
    setForm({
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
    })
    setErrors({})
    setError(null)
    setSuccess(null)
    setEditing(false)
    setExpanded(false)
  }

  function validateForm() {
    const nextErrors: AccountFormErrors = {}

    const firstNameError = validate(form.firstName, [required, maxLength(100)])
    const lastNameError = validate(form.lastName, [required, maxLength(100)])

    if (firstNameError) {
      nextErrors.firstName = firstNameError
    }

    if (lastNameError) {
      nextErrors.lastName = lastNameError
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
      await updateUser(form.firstName.trim(), form.lastName.trim())

      setEditing(false)
      setExpanded(false)
      setErrors({})
      setSuccess(t('profile.profileUpdated'))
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
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="profile-section" aria-labelledby="account-heading">
      <div className="profile-section-header profile-section-header-actions">
        <button
          type="button"
          className="profile-section-toggle"
          aria-expanded={expanded}
          aria-controls="account-information-content"
          onClick={toggleExpanded}
          disabled={editing}
        >
          <h2 id="account-heading">{t('profile.accountInformation')}</h2>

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
              {t('profile.editAccount')}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={startEditing}
            >
              {t('profile.editAccount')}
            </button>
          ))}
      </div>

      {success && <p role="status">{success}</p>}
      {error && <p role="alert">{error}</p>}

      {expanded && (
        <div id="account-information-content">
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
                    {t('profile.firstName')}
                    <input
                      value={form.firstName}
                      maxLength={100}
                      required
                      aria-invalid={Boolean(errors.firstName)}
                      aria-describedby={
                        errors.firstName
                          ? 'account-first-name-error'
                          : undefined
                      }
                      onChange={(event) => {
                        setForm((current) => ({
                          ...current,
                          firstName: event.target.value,
                        }))
                        clearError('firstName')
                      }}
                    />
                    {errors.firstName && (
                      <span
                        id="account-first-name-error"
                        className="profile-field-error"
                      >
                        {getValidationMessage(errors.firstName, t)}
                      </span>
                    )}
                  </label>

                  <label>
                    {t('profile.lastName')}
                    <input
                      value={form.lastName}
                      maxLength={100}
                      required
                      aria-invalid={Boolean(errors.lastName)}
                      aria-describedby={
                        errors.lastName ? 'account-last-name-error' : undefined
                      }
                      onChange={(event) => {
                        setForm((current) => ({
                          ...current,
                          lastName: event.target.value,
                        }))
                        clearError('lastName')
                      }}
                    />
                    {errors.lastName && (
                      <span
                        id="account-last-name-error"
                        className="profile-field-error"
                      >
                        {getValidationMessage(errors.lastName, t)}
                      </span>
                    )}
                  </label>
                </div>

                <label>
                  {t('common.email')}
                  <input value={user?.email ?? ''} readOnly disabled />
                </label>
              </div>

              <div className="profile-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? t('common.saving') : t('profile.saveAccount')}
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
                <dt>{t('profile.firstName')}</dt>
                <dd>{user?.firstName || t('common.notSpecified')}</dd>
              </div>

              <div>
                <dt>{t('profile.lastName')}</dt>
                <dd>{user?.lastName || t('common.notSpecified')}</dd>
              </div>

              <div>
                <dt>{t('common.email')}</dt>
                <dd>{user?.email || t('common.notSpecified')}</dd>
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
          )}
        </div>
      )}
    </section>
  )
}

export default AccountInformationSection
