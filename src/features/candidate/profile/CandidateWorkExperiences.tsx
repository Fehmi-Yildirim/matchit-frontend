import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/useAuth'
import { useTranslation } from '../../../i18n/useTranslation'
import { EMPLOYMENT_TYPES } from '../../../types/job'
import {
  createWorkExperience,
  updateWorkExperience,
  deleteWorkExperience,
} from '../candidate.api'
import type {
  WorkExperience,
  WorkExperienceInput,
  WorkExperienceTranslationInput,
  EmploymentType,
} from '../../../types/candidate'

type Locale = 'nl' | 'en'

interface TranslationForm {
  jobTitle: string
  companyName: string
  description: string
}

interface FormValues {
  employmentType: EmploymentType
  startDate: string
  endDate: string
  isCurrent: boolean
  translations: Record<Locale, TranslationForm>
}

interface Props {
  workExperiences: WorkExperience[]
  onRefresh: () => Promise<void>
}

const emptyTranslation: TranslationForm = {
  jobTitle: '',
  companyName: '',
  description: '',
}

const emptyForm: FormValues = {
  employmentType: 'FULL_TIME',
  startDate: '',
  endDate: '',
  isCurrent: false,
  translations: {
    nl: { ...emptyTranslation },
    en: { ...emptyTranslation },
  },
}

function toDateInput(value?: string | null): string {
  if (!value) return ''
  return value.slice(0, 10)
}

function formatDate(value?: string | null): string {
  if (!value) return ''

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

function CandidateWorkExperiences({ workExperiences, onRefresh }: Props) {
  const { user } = useAuth()
  const { t, language } = useTranslation()

  const isDemo = user?.isDemo === true
  const activeLocale: Locale = language === 'en' ? 'en' : 'nl'

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formValues, setFormValues] = useState<FormValues>({
    ...emptyForm,
    translations: {
      nl: { ...emptyTranslation },
      en: { ...emptyTranslation },
    },
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    if (!formOpen) return

    setError(null)
  }, [activeLocale, formOpen])

  function updateField<K extends keyof FormValues>(
    name: K,
    value: FormValues[K],
  ) {
    setFormValues((current) => ({
      ...current,
      [name]: value,
    }))
  }

  function updateTranslationField(
    locale: Locale,
    name: keyof TranslationForm,
    value: string,
  ) {
    setFormValues((current) => ({
      ...current,
      translations: {
        ...current.translations,
        [locale]: {
          ...current.translations[locale],
          [name]: value,
        },
      },
    }))
  }

  function openCreateForm() {
    setEditingId(null)
    setFormValues({
      ...emptyForm,
      translations: {
        nl: { ...emptyTranslation },
        en: { ...emptyTranslation },
      },
    })
    setFormOpen(true)
    setError(null)
    setSuccess(null)
  }

  function openEditForm(experience: WorkExperience) {
    const translations: Record<Locale, TranslationForm> = {
      nl: { ...emptyTranslation },
      en: { ...emptyTranslation },
    }

    experience.translations.forEach((translation) => {
      if (translation.locale === 'nl' || translation.locale === 'en') {
        translations[translation.locale] = {
          jobTitle: translation.jobTitle ?? '',
          companyName: translation.companyName ?? '',
          description: translation.description ?? '',
        }
      }
    })

    setEditingId(experience.id)
    setFormValues({
      employmentType: experience.employmentType ?? 'FULL_TIME',
      startDate: toDateInput(experience.startDate),
      endDate: toDateInput(experience.endDate),
      isCurrent: experience.isCurrent,
      translations,
    })
    setFormOpen(true)
    setError(null)
    setSuccess(null)
  }

  function closeForm() {
    setFormOpen(false)
    setEditingId(null)
    setFormValues({
      ...emptyForm,
      translations: {
        nl: { ...emptyTranslation },
        en: { ...emptyTranslation },
      },
    })
    setError(null)
  }

  async function saveForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isDemo || submitting) return

    const activeTranslation = formValues.translations[activeLocale]

    if (
      !activeTranslation.jobTitle.trim() ||
      !activeTranslation.companyName.trim()
    ) {
      setError(t('professionalProfile.errors.save'))
      return
    }

    const translations: WorkExperienceTranslationInput[] = []

    if (editingId) {
      const existingExperience = workExperiences.find(
        (experience) => experience.id === editingId,
      )

      existingExperience?.translations.forEach((translation) => {
        if (
          (translation.locale === 'nl' || translation.locale === 'en') &&
          translation.locale !== activeLocale
        ) {
          translations.push({
            locale: translation.locale,
            jobTitle: translation.jobTitle,
            companyName: translation.companyName,
            description: translation.description,
          })
        }
      })
    }

    translations.push({
      locale: activeLocale,
      jobTitle: activeTranslation.jobTitle.trim(),
      companyName: activeTranslation.companyName.trim(),
      description: activeTranslation.description.trim() || null,
    })

    setSubmitting(true)
    setError(null)
    setSuccess(null)

    const input: WorkExperienceInput = {
      translations,
      employmentType: formValues.employmentType,
      startDate: formValues.startDate,
      endDate: formValues.isCurrent ? null : formValues.endDate || null,
      isCurrent: formValues.isCurrent,
    }

    try {
      if (editingId) {
        await updateWorkExperience(editingId, input)
      } else {
        await createWorkExperience(input)
      }

      await onRefresh()

      closeForm()
      setSuccess(t('professionalProfile.saved'))
    } catch {
      setError(t('professionalProfile.errors.save'))
    } finally {
      setSubmitting(false)
    }
  }

  async function removeItem(id: string) {
    if (isDemo || submitting) return

    if (!window.confirm(t('professionalProfile.confirmDelete'))) {
      return
    }

    setSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      await deleteWorkExperience(id)
      await onRefresh()

      setSuccess(t('professionalProfile.deleted'))
    } catch {
      setError(t('professionalProfile.errors.delete'))
    } finally {
      setSubmitting(false)
    }
  }

  function renderTranslationFields(locale: Locale) {
    const translation = formValues.translations[locale]

    return (
      <div className="professional-translation-fields">
        <label className="professional-field">
          <span>{t('professionalProfile.fields.jobTitle')}</span>
          <input
            className="form-control"
            type="text"
            value={translation.jobTitle}
            onChange={(event) =>
              updateTranslationField(locale, 'jobTitle', event.target.value)
            }
            required
            maxLength={150}
            disabled={submitting}
          />
        </label>

        <label className="professional-field">
          <span>{t('professionalProfile.fields.companyName')}</span>
          <input
            className="form-control"
            type="text"
            value={translation.companyName}
            onChange={(event) =>
              updateTranslationField(locale, 'companyName', event.target.value)
            }
            required
            maxLength={150}
            disabled={submitting}
          />
        </label>

        <label className="professional-field">
          <span>{t('professionalProfile.fields.description')}</span>
          <textarea
            className="form-control"
            rows={4}
            maxLength={2000}
            value={translation.description}
            onChange={(event) =>
              updateTranslationField(locale, 'description', event.target.value)
            }
            disabled={submitting}
          />
        </label>
      </div>
    )
  }

  return (
    <>
      <div className="professional-section-heading">
        <h3>{t('professionalProfile.workExperiences')}</h3>

        {!isDemo && !formOpen && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={openCreateForm}
          >
            {t('professionalProfile.add')}
          </button>
        )}
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="form-success" role="status">
          {success}
        </p>
      )}

      {formOpen && (
        <form className="professional-form" onSubmit={saveForm}>
          {renderTranslationFields(activeLocale)}

          <label className="professional-field">
            <span>{t('professionalProfile.fields.employmentType')}</span>
            <select
              className="form-control"
              value={formValues.employmentType}
              onChange={(event) =>
                updateField(
                  'employmentType',
                  event.target.value as EmploymentType,
                )
              }
              disabled={submitting}
            >
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(`professionalProfile.employmentTypes.${type}` as never)}
                </option>
              ))}
            </select>
          </label>

          <div className="professional-date-fields">
            <label className="professional-field">
              <span>{t('professionalProfile.fields.startDate')}</span>
              <input
                className="form-control"
                type="date"
                value={formValues.startDate}
                onChange={(event) =>
                  updateField('startDate', event.target.value)
                }
                required
                disabled={submitting}
              />
            </label>

            {!formValues.isCurrent && (
              <label className="professional-field">
                <span>{t('professionalProfile.fields.endDate')}</span>
                <input
                  className="form-control"
                  type="date"
                  value={formValues.endDate}
                  onChange={(event) =>
                    updateField('endDate', event.target.value)
                  }
                  disabled={submitting}
                />
              </label>
            )}
          </div>

          <label className="professional-checkbox">
            <input
              type="checkbox"
              checked={formValues.isCurrent}
              onChange={(event) =>
                updateField('isCurrent', event.target.checked)
              }
              disabled={submitting}
            />
            <span>{t('professionalProfile.fields.currentlyWorking')}</span>
          </label>

          <div className="professional-form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? t('professionalProfile.saving')
                : editingId
                  ? t('professionalProfile.update')
                  : t('professionalProfile.save')}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={closeForm}
              disabled={submitting}
            >
              {t('professionalProfile.cancel')}
            </button>
          </div>
        </form>
      )}

      {!formOpen && workExperiences.length === 0 && (
        <p className="professional-empty">{t('professionalProfile.empty')}</p>
      )}

      {!formOpen && workExperiences.length > 0 && (
        <div className="professional-items">
          {workExperiences.map((experience) => {
            const translation =
              experience.translations.find(
                (item) => item.locale === activeLocale,
              ) ?? experience.translations[0]

            return (
              <article className="professional-item" key={experience.id}>
                <div className="professional-item-details">
                  <h4>{translation?.jobTitle || t('common.notSpecified')}</h4>

                  <p>{translation?.companyName || t('common.notSpecified')}</p>

                  <small>
                    {formatDate(experience.startDate)} –{' '}
                    {experience.isCurrent
                      ? t('professionalProfile.present')
                      : formatDate(experience.endDate)}
                    {experience.employmentType &&
                      ` · ${t(
                        `professionalProfile.employmentTypes.${experience.employmentType}` as never,
                      )}`}
                  </small>

                  {translation?.description && <p>{translation.description}</p>}
                </div>

                {!isDemo && (
                  <div className="professional-item-actions">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => openEditForm(experience)}
                      disabled={submitting}
                    >
                      {t('professionalProfile.edit')}
                    </button>

                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => void removeItem(experience.id)}
                      disabled={submitting}
                    >
                      {t('professionalProfile.delete')}
                    </button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </>
  )
}

export default CandidateWorkExperiences
