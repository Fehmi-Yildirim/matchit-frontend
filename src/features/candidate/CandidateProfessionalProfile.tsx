import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import { useTranslation } from '../../i18n/useTranslation'
import {
  createWorkExperience,
  updateWorkExperience,
  deleteWorkExperience,
  createEducation,
  updateEducation,
  deleteEducation,
  createCertification,
  updateCertification,
  deleteCertification,
  createCandidateLanguage,
  updateCandidateLanguage,
  deleteCandidateLanguage,
  getCandidateProfessionalProfile,
} from './candidate.api'
import type {
  CandidateProfessionalProfile as ProfessionalProfile,
  WorkExperience,
  Education,
  Certification,
  CandidateLanguage,
  EmploymentType,
  LanguageProficiency,
} from '../../types/candidate'
import './CandidateProfessionalProfile.css'

type Section = 'workExperiences' | 'educations' | 'certifications' | 'languages'
type FormValues = Record<string, string | boolean>

const emptyProfile: ProfessionalProfile = {
  workExperiences: [],
  educations: [],
  certifications: [],
  languages: [],
}

const employmentTypes: EmploymentType[] = [
  'FULL_TIME',
  'PART_TIME',
  'CONTRACT',
  'FREELANCE',
  'INTERNSHIP',
]

const languageProficiencies: LanguageProficiency[] = [
  'BASIC',
  'CONVERSATIONAL',
  'PROFESSIONAL',
  'FLUENT',
  'NATIVE',
]

const emptyForms: Record<Section, FormValues> = {
  workExperiences: {
    jobTitle: '',
    companyName: '',
    employmentType: 'FULL_TIME',
    startDate: '',
    endDate: '',
    isCurrent: false,
    description: '',
  },
  educations: {
    institutionName: '',
    degree: '',
    fieldOfStudy: '',
    startDate: '',
    endDate: '',
    description: '',
  },
  certifications: {
    name: '',
    issuingOrganization: '',
    issueDate: '',
    expirationDate: '',
    credentialId: '',
    credentialUrl: '',
  },
  languages: {
    language: '',
    proficiency: 'PROFESSIONAL',
  },
}

const sectionKeys: Section[] = [
  'workExperiences',
  'educations',
  'certifications',
  'languages',
]

function toDateInput(value?: string | Date | null): string {
  if (!value) return ''
  return new Date(value).toISOString().slice(0, 10)
}

function formatDate(value?: string | Date | null): string {
  if (!value) return ''
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

function cleanValues(values: FormValues): Record<string, string | boolean> {
  const cleaned = Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      typeof value === 'string' ? value.trim() : value,
    ]),
  ) as Record<string, string | boolean>

  const optionalDateFields = [
    'startDate',
    'endDate',
    'issueDate',
    'expirationDate',
  ]

  for (const field of optionalDateFields) {
    if (cleaned[field] === '') {
      delete cleaned[field]
    }
  }

  return cleaned
}

export default function CandidateProfessionalProfile() {
  const { user } = useAuth()
  const { t } = useTranslation()
  const isDemo = Boolean(user?.isDemo)

  const [profile, setProfile] = useState<ProfessionalProfile>(emptyProfile)
  const [activeSection, setActiveSection] = useState<Section>('workExperiences')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formValues, setFormValues] = useState<FormValues>(
    emptyForms.workExperiences,
  )
  const [formOpen, setFormOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const loadProfile = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const result = await getCandidateProfessionalProfile()
      setProfile(result)
    } catch {
      setError(t('professionalProfile.errors.load'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    void loadProfile()
  }, [loadProfile])

  const changeSection = (section: Section) => {
    setActiveSection(section)
    setFormOpen(false)
    setEditingId(null)
    setFormValues({ ...emptyForms[section] })
    setError('')
  }

  const openCreateForm = () => {
    setEditingId(null)
    setFormValues({ ...emptyForms[activeSection] })
    setFormOpen(true)
    setError('')
  }

  const openEditForm = (item: Record<string, unknown>) => {
    const values: FormValues = { ...emptyForms[activeSection] }

    Object.keys(values).forEach((key) => {
      const value = item[key]
      if (
        key === 'startDate' ||
        key === 'endDate' ||
        key === 'issueDate' ||
        key === 'expirationDate'
      ) {
        values[key] = toDateInput(value as string | Date | null | undefined)
      } else if (typeof value === 'boolean') {
        values[key] = value
      } else if (value !== null && value !== undefined) {
        values[key] = String(value)
      }
    })

    setEditingId(String(item.id))
    setFormValues(values)
    setFormOpen(true)
    setError('')
  }

  const updateField = (name: string, value: string | boolean) => {
    setFormValues((current) => ({ ...current, [name]: value }))
  }

  const saveForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isDemo) return

    setSaving(true)
    setError('')

    const values = cleanValues(formValues)

    try {
      if (activeSection === 'workExperiences') {
        if (values.isCurrent) {
          delete values.endDate
        }
        if (editingId) {
          await updateWorkExperience(editingId, values as never)
        } else {
          await createWorkExperience(values as never)
        }
      } else if (activeSection === 'educations') {
        if (editingId) {
          await updateEducation(editingId, values as never)
        } else {
          await createEducation(values as never)
        }
      } else if (activeSection === 'certifications') {
        if (editingId) {
          await updateCertification(editingId, values as never)
        } else {
          await createCertification(values as never)
        }
      } else if (editingId) {
        await updateCandidateLanguage(editingId, values as never)
      } else {
        await createCandidateLanguage(values as never)
      }

      setFormOpen(false)
      setEditingId(null)
      await loadProfile()
    } catch {
      setError(t('professionalProfile.errors.save'))
    } finally {
      setSaving(false)
    }
  }

  const removeItem = async (id: string) => {
    if (isDemo) return
    if (!window.confirm(t('professionalProfile.confirmDelete'))) return

    setError('')

    try {
      if (activeSection === 'workExperiences') await deleteWorkExperience(id)
      else if (activeSection === 'educations') await deleteEducation(id)
      else if (activeSection === 'certifications') await deleteCertification(id)
      else await deleteCandidateLanguage(id)

      await loadProfile()
    } catch {
      setError(t('professionalProfile.errors.delete'))
    }
  }

  const items = profile[activeSection] as Array<
    WorkExperience | Education | Certification | CandidateLanguage
  >

  const renderField = (
    name: string,
    label: string,
    type = 'text',
    required = false,
  ) => (
    <label className="professional-field" key={name}>
      <span>{label}</span>
      <input
        className="form-control"
        type={type}
        value={String(formValues[name] ?? '')}
        required={required}
        onChange={(event) => updateField(name, event.target.value)}
      />
    </label>
  )

  const renderSelect = (
    name: string,
    label: string,
    options: string[],
    translate: (value: string) => string,
  ) => (
    <label className="professional-field" key={name}>
      <span>{label}</span>
      <select
        className="form-control"
        value={String(formValues[name] ?? '')}
        onChange={(event) => updateField(name, event.target.value)}
      >
        {options.map((option) => (
          <option value={option} key={option}>
            {translate(option)}
          </option>
        ))}
      </select>
    </label>
  )

  const renderDescription = () => (
    <label className="professional-field">
      <span>{t('professionalProfile.fields.description')}</span>
      <textarea
        className="form-control"
        rows={4}
        maxLength={2000}
        value={String(formValues.description ?? '')}
        onChange={(event) => updateField('description', event.target.value)}
      />
    </label>
  )

  const renderFormFields = () => {
    if (activeSection === 'workExperiences') {
      return (
        <>
          {renderField(
            'jobTitle',
            t('professionalProfile.fields.jobTitle'),
            'text',
            true,
          )}
          {renderField(
            'companyName',
            t('professionalProfile.fields.companyName'),
            'text',
            true,
          )}
          {renderSelect(
            'employmentType',
            t('professionalProfile.fields.employmentType'),
            employmentTypes,
            (value) =>
              t(`professionalProfile.employmentTypes.${value}` as never),
          )}
          {renderField(
            'startDate',
            t('professionalProfile.fields.startDate'),
            'date',
            true,
          )}
          {!formValues.isCurrent &&
            renderField(
              'endDate',
              t('professionalProfile.fields.endDate'),
              'date',
            )}
          <label className="professional-checkbox">
            <input
              type="checkbox"
              checked={Boolean(formValues.isCurrent)}
              onChange={(event) =>
                updateField('isCurrent', event.target.checked)
              }
            />
            <span>{t('professionalProfile.fields.currentlyWorking')}</span>
          </label>
          {renderDescription()}
        </>
      )
    }

    if (activeSection === 'educations') {
      return (
        <>
          {renderField(
            'institutionName',
            t('professionalProfile.fields.institutionName'),
            'text',
            true,
          )}
          {renderField('degree', t('professionalProfile.fields.degree'))}
          {renderField(
            'fieldOfStudy',
            t('professionalProfile.fields.fieldOfStudy'),
          )}
          {renderField(
            'startDate',
            t('professionalProfile.fields.startDate'),
            'date',
          )}
          {renderField(
            'endDate',
            t('professionalProfile.fields.endDate'),
            'date',
          )}
          {renderDescription()}
        </>
      )
    }

    if (activeSection === 'certifications') {
      return (
        <>
          {renderField(
            'name',
            t('professionalProfile.fields.certificationName'),
            'text',
            true,
          )}
          {renderField(
            'issuingOrganization',
            t('professionalProfile.fields.issuingOrganization'),
            'text',
            true,
          )}
          {renderField(
            'issueDate',
            t('professionalProfile.fields.issueDate'),
            'date',
          )}
          {renderField(
            'expirationDate',
            t('professionalProfile.fields.expirationDate'),
            'date',
          )}
          {renderField(
            'credentialId',
            t('professionalProfile.fields.credentialId'),
          )}
          {renderField(
            'credentialUrl',
            t('professionalProfile.fields.credentialUrl'),
            'url',
          )}
        </>
      )
    }

    return (
      <>
        {renderField(
          'language',
          t('professionalProfile.fields.language'),
          'text',
          true,
        )}
        {renderSelect(
          'proficiency',
          t('professionalProfile.fields.proficiency'),
          languageProficiencies,
          (value) =>
            t(`professionalProfile.proficiencyLevels.${value}` as never),
        )}
      </>
    )
  }

  const renderItemDetails = (
    item: WorkExperience | Education | Certification | CandidateLanguage,
  ) => {
    if (activeSection === 'workExperiences') {
      const experience = item as WorkExperience
      return (
        <>
          <h4>{experience.jobTitle}</h4>
          <p>{experience.companyName}</p>
          <small>
            {formatDate(experience.startDate)} –{' '}
            {experience.isCurrent
              ? t('professionalProfile.present')
              : formatDate(experience.endDate)}
            {experience.employmentType &&
              ` · ${t(`professionalProfile.employmentTypes.${experience.employmentType}` as never)}`}
          </small>
          {experience.description && <p>{experience.description}</p>}
        </>
      )
    }

    if (activeSection === 'educations') {
      const education = item as Education
      return (
        <>
          <h4>{education.institutionName}</h4>
          {(education.degree || education.fieldOfStudy) && (
            <p>
              {[education.degree, education.fieldOfStudy]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
          <small>
            {formatDate(education.startDate)} – {formatDate(education.endDate)}
          </small>
          {education.description && <p>{education.description}</p>}
        </>
      )
    }

    if (activeSection === 'certifications') {
      const certification = item as Certification
      return (
        <>
          <h4>{certification.name}</h4>
          <p>{certification.issuingOrganization}</p>
          {certification.issueDate && (
            <small>
              {t('professionalProfile.fields.issueDate')}:{' '}
              {formatDate(certification.issueDate)}
            </small>
          )}
          {certification.credentialId && <p>{certification.credentialId}</p>}
          {certification.credentialUrl && (
            <p>
              <a
                href={certification.credentialUrl}
                target="_blank"
                rel="noreferrer"
              >
                {t('professionalProfile.fields.viewCredential')}
              </a>
            </p>
          )}
        </>
      )
    }

    const language = item as CandidateLanguage
    return (
      <>
        <h4>{language.language}</h4>
        <p>
          {t(
            `professionalProfile.proficiencyLevels.${language.proficiency}` as never,
          )}
        </p>
      </>
    )
  }

  if (loading) {
    return (
      <section className="professional-profile">
        <p className="professional-empty">{t('professionalProfile.loading')}</p>
      </section>
    )
  }

  return (
    <section className="professional-profile">
      <div className="professional-profile-header">
        <div>
          <p className="profile-eyebrow">{t('professionalProfile.eyebrow')}</p>
          <h2>{t('professionalProfile.title')}</h2>
          <p className="professional-demo-notice">
            {isDemo && t('professionalProfile.demoNotice')}
          </p>
        </div>
      </div>

      {error && (
        <div className="professional-error" role="alert">
          {error}
        </div>
      )}

      <div className="professional-tabs" role="tablist">
        {sectionKeys.map((section) => (
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === section}
            className={activeSection === section ? 'active' : ''}
            key={section}
            onClick={() => changeSection(section)}
          >
            {t(`professionalProfile.sections.${section}` as never)}
            <span className="professional-tab-count">
              {profile[section].length}
            </span>
          </button>
        ))}
      </div>

      <div className="professional-section-content">
        <div className="professional-section-heading">
          <h3>{t(`professionalProfile.sections.${activeSection}` as never)}</h3>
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

        {formOpen && (
          <form className="professional-form" onSubmit={saveForm}>
            {renderFormFields()}
            <div className="professional-form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving
                  ? t('professionalProfile.saving')
                  : editingId
                    ? t('professionalProfile.update')
                    : t('professionalProfile.save')}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setFormOpen(false)}
                disabled={saving}
              >
                {t('professionalProfile.cancel')}
              </button>
            </div>
          </form>
        )}

        {!formOpen && items.length === 0 && (
          <p className="professional-empty">{t('professionalProfile.empty')}</p>
        )}

        {!formOpen && items.length > 0 && (
          <div className="professional-items">
            {items.map((item) => (
              <article className="professional-item" key={item.id}>
                <div className="professional-item-details">
                  {renderItemDetails(item)}
                </div>
                {!isDemo && (
                  <div className="professional-item-actions">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() =>
                        openEditForm(item as unknown as Record<string, unknown>)
                      }
                    >
                      {t('professionalProfile.edit')}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => void removeItem(item.id)}
                    >
                      {t('professionalProfile.delete')}
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
