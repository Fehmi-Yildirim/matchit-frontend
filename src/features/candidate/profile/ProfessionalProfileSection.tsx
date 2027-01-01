import { useCallback, useEffect, useId, useState, type FormEvent } from 'react'
import ConfirmDialog from '../../../components/ConfirmDialog/ConfirmDialog'
import LoadingState from '../../../components/feedback/LoadingState'
import { useAuth } from '../../auth/useAuth'
import { useTranslation } from '../../../i18n/useTranslation'
import { ApiError } from '../../../services/api/apiError'
import { EMPLOYMENT_TYPES } from '../../../types/job'
import {
  createCandidateSkill,
  deleteCandidateSkill,
  getCandidateProfessionalProfile,
  getCandidateSkills,
  getSkills,
  updateCandidateSkill,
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
  saveCandidateProfileTranslation,
  deleteCandidateProfileTranslation,
} from '../candidate.api'
import type {
  CandidateSkill,
  CandidateSkillInput,
  CandidateSkillUpdateInput,
  Skill,
  CandidateProfessionalProfile as ProfessionalProfile,
  WorkExperience,
  Education,
  Certification,
  CandidateLanguage,
  LanguageProficiency,
} from '../../../types/candidate'
import {
  LANGUAGE_PROFICIENCIES,
  EXPERIENCE_OPTIONS,
  PROFICIENCY_LEVELS,
  DEFAULT_LANGUAGE_PROFICIENCY,
} from '../../../constants/candidate'

type Section =
  | 'translations'
  | 'skills'
  | 'workExperiences'
  | 'educations'
  | 'certifications'
  | 'languages'

type FormValues = Record<string, string | boolean>
type Locale = 'nl' | 'en'

interface ProfileTranslation {
  id: string
  locale: Locale
  headline: string | null
  summary: string | null
  competencies: string[]
  interests: string[]
  createdAt: string
  updatedAt: string
}

interface TranslationForm {
  headline: string
  summary: string
  competencies: string
  interests: string
}

interface ProfessionalProfileData extends ProfessionalProfile {
  profileTranslations: ProfileTranslation[]
}

const emptyProfile: ProfessionalProfileData = {
  workExperiences: [],
  educations: [],
  certifications: [],
  languages: [],
  profileTranslations: [],
}

const sectionKeys: Section[] = [
  'translations',
  'skills',
  'workExperiences',
  'educations',
  'certifications',
  'languages',
]

const emptyForms: Record<
  Exclude<Section, 'translations' | 'skills' | 'languages'>,
  FormValues
> = {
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
}

const emptyTranslationForm: TranslationForm = {
  headline: '',
  summary: '',
  competencies: '',
  interests: '',
}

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

function toTranslationForm(
  translation: ProfileTranslation | undefined,
): TranslationForm {
  if (!translation) return { ...emptyTranslationForm }

  return {
    headline: translation.headline ?? '',
    summary: translation.summary ?? '',
    competencies: translation.competencies.join('\n'),
    interests: translation.interests.join('\n'),
  }
}

function toList(value: string): string[] {
  return value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)
}

function getTranslationCount(profile: ProfessionalProfileData): number {
  return profile.profileTranslations.length
}

function ProfessionalProfileSection() {
  const { user } = useAuth()
  const { t, language } = useTranslation()
  const isDemo = user?.isDemo === true
  const headingId = useId()

  const activeLocale: Locale = language === 'en' ? 'en' : 'nl'

  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState(false)

  const [profile, setProfile] = useState<ProfessionalProfileData>(emptyProfile)
  const [candidateSkills, setCandidateSkills] = useState<CandidateSkill[]>([])
  const [skills, setSkills] = useState<Skill[]>([])

  const [selectedLanguage, setSelectedLanguage] = useState('')
  const [selectedProficiency, setSelectedProficiency] = useState<
    LanguageProficiency | ''
  >('')
  const [languageEditingId, setLanguageEditingId] = useState<string | null>(
    null,
  )
  const [editingLanguageName, setEditingLanguageName] = useState('')
  const [editingLanguageProficiency, setEditingLanguageProficiency] =
    useState<LanguageProficiency>(DEFAULT_LANGUAGE_PROFICIENCY)
  const [openLanguageMenuId, setOpenLanguageMenuId] = useState<string | null>(
    null,
  )
  const [languageToDelete, setLanguageToDelete] =
    useState<CandidateLanguage | null>(null)

  const [activeSection, setActiveSection] = useState<Section>('translations')

  const [translationForm, setTranslationForm] =
    useState<TranslationForm>(emptyTranslationForm)
  const [translationEditing, setTranslationEditing] = useState(false)

  const [formValues, setFormValues] = useState<FormValues>(
    emptyForms.workExperiences,
  )
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const [selectedSkillId, setSelectedSkillId] = useState('')
  const [addProficiencyLevel, setAddProficiencyLevel] = useState<number | ''>(
    '',
  )
  const [addYearsOfExperience, setAddYearsOfExperience] = useState<number | ''>(
    '',
  )
  const [skillEditingId, setSkillEditingId] = useState<string | null>(null)
  const [proficiencyLevel, setProficiencyLevel] = useState(1)
  const [yearsOfExperience, setYearsOfExperience] = useState(0)
  const [openSkillMenuId, setOpenSkillMenuId] = useState<string | null>(null)
  const [skillToDelete, setSkillToDelete] = useState<CandidateSkill | null>(
    null,
  )

  const [loading, setLoading] = useState(true)
  const [skillsLoading, setSkillsLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadProfile = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const result = await getCandidateProfessionalProfile()

      setProfile({
        ...emptyProfile,
        ...result,
        profileTranslations:
          (result as ProfessionalProfileData).profileTranslations ?? [],
      })
    } catch {
      setError(t('professionalProfile.errors.load'))
    } finally {
      setLoading(false)
    }
  }, [t])

  const loadSkills = useCallback(async () => {
    setSkillsLoading(true)

    try {
      const [candidateSkillsResult, skillsResult] = await Promise.all([
        getCandidateSkills(),
        getSkills(),
      ])

      setCandidateSkills(candidateSkillsResult)
      setSkills(skillsResult)
    } catch {
      setError(t('candidateSkills.loadError'))
    } finally {
      setSkillsLoading(false)
    }
  }, [t])

  useEffect(() => {
    void Promise.all([loadProfile(), loadSkills()])
  }, [loadProfile, loadSkills])

  const currentTranslation = profile.profileTranslations.find(
    (translation) => translation.locale === activeLocale,
  )

  useEffect(() => {
    setTranslationForm(toTranslationForm(currentTranslation))
    setTranslationEditing(false)
  }, [activeLocale, currentTranslation])

  const items =
    activeSection !== 'translations' && activeSection !== 'skills'
      ? profile[activeSection]
      : []

  const availableSkills = skills.filter(
    (skill) =>
      !candidateSkills.some(
        (candidateSkill) => candidateSkill.skillId === skill.id,
      ),
  )

  function resetLanguageEditing() {
    setLanguageEditingId(null)
    setEditingLanguageName('')
    setEditingLanguageProficiency(DEFAULT_LANGUAGE_PROFICIENCY)
  }

  function finishEditing() {
    setEditing(false)
    setFormOpen(false)
    setEditingId(null)
    setTranslationEditing(false)
    setSkillEditingId(null)
    setOpenSkillMenuId(null)
    setSkillToDelete(null)
    resetLanguageEditing()
    setOpenLanguageMenuId(null)
    setLanguageToDelete(null)
  }

  function toggleExpanded() {
    if (editing) return
    setExpanded((current) => !current)
  }

  function cancelEditing() {
    setEditing(false)
    setExpanded(false)
    setFormOpen(false)
    setEditingId(null)
    setTranslationEditing(false)
    setSkillEditingId(null)
    setSkillToDelete(null)
    setOpenSkillMenuId(null)
    resetLanguageEditing()
    setOpenLanguageMenuId(null)
    setLanguageToDelete(null)
    setError(null)
    setSuccess(null)
    setFormValues({ ...emptyForms.workExperiences })
    setTranslationForm(toTranslationForm(currentTranslation))
  }

  function changeSection(section: Section) {
    setActiveSection(section)
    setFormOpen(false)
    setEditingId(null)
    setTranslationEditing(false)
    setSkillEditingId(null)
    setOpenSkillMenuId(null)
    resetLanguageEditing()
    setOpenLanguageMenuId(null)
    setLanguageToDelete(null)
    setError(null)
    setSuccess(null)

    if (
      section !== 'translations' &&
      section !== 'skills' &&
      section !== 'languages'
    ) {
      setFormValues({
        ...emptyForms[section],
      })
    }
  }

  function startTranslationEditing() {
    if (isDemo) return

    setTranslationForm(toTranslationForm(currentTranslation))
    setTranslationEditing(true)
    setError(null)
    setSuccess(null)
  }

  async function saveTranslation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isDemo) return

    setSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      const input = {
        headline: translationForm.headline.trim() || undefined,
        summary: translationForm.summary.trim() || undefined,
        competencies: toList(translationForm.competencies),
        interests: toList(translationForm.interests),
      }

      await saveCandidateProfileTranslation(activeLocale, input)
      await loadProfile()

      setSuccess(t('professionalProfile.translationSaved'))
      finishEditing()
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 400) {
        setError(t('professionalProfile.translationInvalid'))
      } else {
        setError(t('professionalProfile.errors.save'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function deleteTranslation() {
    if (isDemo || !currentTranslation) return
    if (!window.confirm(t('professionalProfile.translationConfirmDelete'))) {
      return
    }

    setSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      await deleteCandidateProfileTranslation(activeLocale)
      await loadProfile()

      setTranslationForm({ ...emptyTranslationForm })
      setSuccess(t('professionalProfile.translationDeleted'))
      finishEditing()
    } catch {
      setError(t('professionalProfile.errors.delete'))
    } finally {
      setSubmitting(false)
    }
  }

  function openCreateForm() {
    if (
      activeSection === 'translations' ||
      activeSection === 'skills' ||
      activeSection === 'languages'
    ) {
      return
    }

    setEditingId(null)
    setFormValues({ ...emptyForms[activeSection] })
    setFormOpen(true)
    setError(null)
    setSuccess(null)
  }

  function openEditForm(item: Record<string, unknown>) {
    if (
      activeSection === 'translations' ||
      activeSection === 'skills' ||
      activeSection === 'languages'
    ) {
      return
    }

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
    setError(null)
    setSuccess(null)
  }

  function updateField(name: string, value: string | boolean) {
    setFormValues((current) => ({
      ...current,
      [name]: value,
    }))
  }

  async function saveForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (
      isDemo ||
      activeSection === 'translations' ||
      activeSection === 'skills' ||
      activeSection === 'languages'
    ) {
      return
    }

    setSubmitting(true)
    setError(null)
    setSuccess(null)

    const values = cleanValues(formValues)

    try {
      if (activeSection === 'workExperiences') {
        if (values.isCurrent) delete values.endDate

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
        const certificationValues = {
          ...values,
          credentialId:
            typeof values.credentialId === 'string'
              ? values.credentialId.trim() || null
              : null,
          credentialUrl:
            typeof values.credentialUrl === 'string'
              ? values.credentialUrl.trim() || null
              : null,
        }

        if (editingId) {
          await updateCertification(editingId, certificationValues as never)
        } else {
          await createCertification(certificationValues as never)
        }
      }

      await loadProfile()

      setSuccess(t('professionalProfile.saved'))
      finishEditing()
    } catch {
      setError(t('professionalProfile.errors.save'))
    } finally {
      setSubmitting(false)
    }
  }

  async function removeItem(id: string) {
    if (isDemo) return
    if (!window.confirm(t('professionalProfile.confirmDelete'))) return

    setSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      if (activeSection === 'workExperiences') {
        await deleteWorkExperience(id)
      } else if (activeSection === 'educations') {
        await deleteEducation(id)
      } else if (activeSection === 'certifications') {
        await deleteCertification(id)
      }

      await loadProfile()

      setSuccess(t('professionalProfile.deleted'))
      finishEditing()
    } catch {
      setError(t('professionalProfile.errors.delete'))
    } finally {
      setSubmitting(false)
    }
  }

  function renderField(
    name: string,
    label: string,
    type = 'text',
    required = false,
  ) {
    return (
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
  }

  function renderSelect(
    name: string,
    label: string,
    options: string[],
    translate: (value: string) => string,
  ) {
    return (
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
  }

  function renderDescription() {
    return (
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
  }

  function renderFormFields() {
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
            [...EMPLOYMENT_TYPES],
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

    return null
  }

  function renderItemDetails(item: WorkExperience | Education | Certification) {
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

  function resetSkillForm() {
    setProficiencyLevel(1)
    setYearsOfExperience(0)
    setSkillEditingId(null)
  }

  function startSkillEditing(skill: CandidateSkill) {
    if (isDemo) return

    setSkillEditingId(skill.id)
    setOpenSkillMenuId(null)
    setProficiencyLevel(skill.proficiencyLevel || 1)
    setYearsOfExperience(Math.max(0, Number(skill.yearsOfExperience) || 0))
    setError(null)
    setSuccess(null)
  }

  function getExperienceOptions(currentValue?: number) {
    if (
      currentValue !== undefined &&
      !EXPERIENCE_OPTIONS.includes(currentValue)
    ) {
      return [...EXPERIENCE_OPTIONS, currentValue].sort((a, b) => a - b)
    }

    return EXPERIENCE_OPTIONS
  }

  async function handleAddSkill(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isDemo) return

    if (!selectedSkillId) {
      setError(t('candidateSkills.selectRequired'))
      return
    }

    if (addProficiencyLevel === '') {
      setError(t('candidateSkills.selectProficiencyRequired'))
      return
    }

    if (addYearsOfExperience === '') {
      setError(t('candidateSkills.selectExperienceRequired'))
      return
    }

    setSubmitting(true)
    setError(null)
    setSuccess(null)

    const input: CandidateSkillInput = {
      skillId: selectedSkillId,
      proficiencyLevel: addProficiencyLevel,
      yearsOfExperience: addYearsOfExperience,
    }

    try {
      const created = await createCandidateSkill(input)

      setCandidateSkills((current) => [created, ...current])
      setSelectedSkillId('')
      setAddProficiencyLevel('')
      setAddYearsOfExperience('')

      setSuccess(t('candidateSkills.added'))
      finishEditing()
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 409) {
        setError(t('candidateSkills.duplicate'))
      } else if (caught instanceof ApiError && caught.status === 404) {
        setError(t('candidateSkills.notFound'))
      } else {
        setError(t('candidateSkills.addError'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdateSkill(id: string) {
    if (isDemo) return

    setSubmitting(true)
    setError(null)
    setSuccess(null)

    const input: CandidateSkillUpdateInput = {
      proficiencyLevel,
      yearsOfExperience: Math.max(0, Number(yearsOfExperience) || 0),
    }

    try {
      const updated = await updateCandidateSkill(id, input)

      setCandidateSkills((current) =>
        current.map((skill) => (skill.id === id ? updated : skill)),
      )

      setSuccess(t('candidateSkills.updated'))
      finishEditing()
    } catch (caught) {
      if (caught instanceof ApiError) {
        const details = caught.details?.message
        const message = Array.isArray(details)
          ? details.join(', ')
          : details || caught.message

        setError(`HTTP ${caught.status}: ${message}`)
      } else {
        setError(
          caught instanceof Error
            ? caught.message
            : t('candidateSkills.updateError'),
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDeleteSkill() {
    if (isDemo || !skillToDelete) return

    const skillId = skillToDelete.id

    setSkillToDelete(null)
    setSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      await deleteCandidateSkill(skillId)

      setCandidateSkills((current) =>
        current.filter((skill) => skill.id !== skillId),
      )

      setSuccess(t('candidateSkills.removed'))
      finishEditing()
    } catch {
      setError(t('candidateSkills.removeError'))
    } finally {
      setSubmitting(false)
    }
  }

  function startLanguageEditing(language: CandidateLanguage) {
    if (isDemo) return

    setLanguageEditingId(language.id)
    setEditingLanguageName(language.language)
    setEditingLanguageProficiency(language.proficiency)
    setOpenLanguageMenuId(null)
    setError(null)
    setSuccess(null)
  }

  async function handleAddLanguage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isDemo) return

    if (!selectedLanguage.trim()) {
      setError(t('professionalProfile.errors.save'))
      return
    }

    if (!selectedProficiency) {
      setError(t('professionalProfile.errors.save'))
      return
    }

    setSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      await createCandidateLanguage({
        language: selectedLanguage.trim(),
        proficiency: selectedProficiency,
      })

      await loadProfile()

      setSelectedLanguage('')
      setSelectedProficiency('')
      setSuccess(t('professionalProfile.saved'))
    } catch {
      setError(t('professionalProfile.errors.save'))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdateLanguage(id: string) {
    if (isDemo) return

    if (!editingLanguageName.trim()) {
      setError(t('professionalProfile.errors.save'))
      return
    }

    setSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      await updateCandidateLanguage(id, {
        language: editingLanguageName.trim(),
        proficiency: editingLanguageProficiency,
      })

      await loadProfile()

      resetLanguageEditing()
      setSuccess(t('professionalProfile.saved'))
    } catch {
      setError(t('professionalProfile.errors.save'))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDeleteLanguage() {
    if (isDemo || !languageToDelete) return

    const languageId = languageToDelete.id

    setLanguageToDelete(null)
    setSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      await deleteCandidateLanguage(languageId)
      await loadProfile()

      setSuccess(t('professionalProfile.deleted'))
    } catch {
      setError(t('professionalProfile.errors.delete'))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading || skillsLoading) {
    return (
      <section className="profile-section professional-profile">
        <div className="profile-section-header">
          <h2 id={headingId}>{t('professionalProfile.title')}</h2>
        </div>
        <LoadingState message={t('professionalProfile.loading')} />
      </section>
    )
  }

  return (
    <section
      className="profile-section professional-profile"
      aria-labelledby={headingId}
    >
      <div className="profile-section-header profile-section-header-actions">
        <button
          type="button"
          className="profile-section-toggle"
          aria-expanded={expanded}
          aria-controls="professional-profile-content"
          onClick={toggleExpanded}
          disabled={editing}
        >
          <h2 id={headingId}>{t('professionalProfile.title')}</h2>
          <span
            className={`profile-section-chevron${expanded ? ' is-open' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {isDemo && expanded && (
        <p className="professional-demo-notice">
          {t('professionalProfile.demoNotice')}
        </p>
      )}

      {success && <p role="status">{success}</p>}

      {error && (
        <div className="professional-error" role="alert">
          {error}
        </div>
      )}

      {expanded && (
        <div id="professional-profile-content">
          <div className="professional-tabs" role="tablist">
            {sectionKeys.map((section) => {
              const count =
                section === 'translations'
                  ? getTranslationCount(profile)
                  : section === 'skills'
                    ? candidateSkills.length
                    : profile[section].length

              return (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSection === section}
                  className={activeSection === section ? 'active' : ''}
                  key={section}
                  onClick={() => changeSection(section)}
                >
                  {section === 'skills'
                    ? t('candidateSkills.title')
                    : section === 'translations'
                      ? t('professionalProfile.translations' as never)
                      : t(`professionalProfile.${section}` as never)}
                  <span className="professional-tab-count">{count}</span>
                </button>
              )
            })}
          </div>

          <div className="professional-section-content">
            {activeSection === 'translations' && (
              <>
                <div className="professional-section-heading">
                  <h3>{t('professionalProfile.translations' as never)}</h3>
                </div>

                {translationEditing ? (
                  <form
                    className="professional-form"
                    onSubmit={(event) => void saveTranslation(event)}
                  >
                    <label className="professional-field">
                      <span>{t('professionalProfile.headline' as never)}</span>
                      <input
                        className="form-control"
                        value={translationForm.headline}
                        maxLength={150}
                        onChange={(event) =>
                          setTranslationForm((current) => ({
                            ...current,
                            headline: event.target.value,
                          }))
                        }
                      />
                    </label>

                    <label className="professional-field">
                      <span>{t('professionalProfile.summary' as never)}</span>
                      <textarea
                        className="form-control"
                        rows={5}
                        maxLength={5000}
                        value={translationForm.summary}
                        onChange={(event) =>
                          setTranslationForm((current) => ({
                            ...current,
                            summary: event.target.value,
                          }))
                        }
                      />
                    </label>

                    <label className="professional-field">
                      <span>
                        {t('professionalProfile.competencies' as never)}
                      </span>
                      <textarea
                        className="form-control"
                        rows={4}
                        maxLength={5000}
                        value={translationForm.competencies}
                        onChange={(event) =>
                          setTranslationForm((current) => ({
                            ...current,
                            competencies: event.target.value,
                          }))
                        }
                      />
                      <small>
                        {t('professionalProfile.competenciesListHint' as never)}
                      </small>
                    </label>

                    <label className="professional-field">
                      <span>{t('professionalProfile.interests' as never)}</span>
                      <textarea
                        className="form-control"
                        rows={4}
                        maxLength={5000}
                        value={translationForm.interests}
                        onChange={(event) =>
                          setTranslationForm((current) => ({
                            ...current,
                            interests: event.target.value,
                          }))
                        }
                      />
                      <small>
                        {t('professionalProfile.interestsListHint' as never)}
                      </small>
                    </label>

                    <div className="professional-form-actions">
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={submitting}
                      >
                        {submitting
                          ? t('professionalProfile.saving')
                          : t('professionalProfile.save')}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => {
                          setTranslationForm(
                            toTranslationForm(currentTranslation),
                          )
                          setTranslationEditing(false)
                        }}
                        disabled={submitting}
                      >
                        {t('professionalProfile.cancel')}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="professional-section-heading">
                      <div className="professional-item-actions">
                        {!isDemo && (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary"
                              onClick={startTranslationEditing}
                            >
                              {currentTranslation
                                ? t('professionalProfile.edit')
                                : t('professionalProfile.add')}
                            </button>

                            {currentTranslation && (
                              <button
                                type="button"
                                className="btn btn-danger"
                                onClick={() => void deleteTranslation()}
                                disabled={submitting}
                              >
                                {t('professionalProfile.delete')}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {!currentTranslation ? (
                      <p className="professional-empty">
                        {t('professionalProfile.translationEmpty' as never)}
                      </p>
                    ) : (
                      <div className="professional-items">
                        <article className="professional-item">
                          <div className="professional-item-details">
                            <h4>
                              {t('professionalProfile.headline' as never)}
                            </h4>
                            <p>
                              {currentTranslation.headline ||
                                t('common.notSpecified')}
                            </p>

                            <h4>{t('professionalProfile.summary' as never)}</h4>
                            <p>
                              {currentTranslation.summary ||
                                t('common.notSpecified')}
                            </p>

                            <h4>
                              {t('professionalProfile.competencies' as never)}
                            </h4>
                            {currentTranslation.competencies.length > 0 ? (
                              <ul>
                                {currentTranslation.competencies.map((item) => (
                                  <li key={item}>{item}</li>
                                ))}
                              </ul>
                            ) : (
                              <p>{t('common.notSpecified')}</p>
                            )}

                            <h4>
                              {t('professionalProfile.interests' as never)}
                            </h4>
                            {currentTranslation.interests.length > 0 ? (
                              <ul>
                                {currentTranslation.interests.map((item) => (
                                  <li key={item}>{item}</li>
                                ))}
                              </ul>
                            ) : (
                              <p>{t('common.notSpecified')}</p>
                            )}
                          </div>
                        </article>
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {activeSection === 'skills' && (
              <>
                <div className="professional-section-heading">
                  <h3>{t('candidateSkills.title')}</h3>
                </div>

                {skillsLoading ? (
                  <LoadingState message={t('candidateSkills.loading')} />
                ) : (
                  <>
                    {!isDemo && (
                      <form
                        className="candidate-skills-add-row"
                        onSubmit={(event) => void handleAddSkill(event)}
                      >
                        <select
                          aria-label={t('candidateSkills.selectSkill')}
                          value={selectedSkillId}
                          onChange={(event) =>
                            setSelectedSkillId(event.target.value)
                          }
                          disabled={submitting}
                          required
                        >
                          <option value="">
                            {t('candidateSkills.selectPlaceholder')}
                          </option>
                          {availableSkills.map((skill) => (
                            <option key={skill.id} value={skill.id}>
                              {skill.name}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label={t('candidateSkills.proficiency')}
                          value={addProficiencyLevel}
                          onChange={(event) =>
                            setAddProficiencyLevel(
                              event.target.value === ''
                                ? ''
                                : Number(event.target.value),
                            )
                          }
                          disabled={submitting}
                          required
                        >
                          <option value="" disabled>
                            {t('candidateSkills.selectProficiency')}
                          </option>
                          {PROFICIENCY_LEVELS.map((level) => (
                            <option key={level} value={level}>
                              {level}/5
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label={t('candidateSkills.experience')}
                          value={addYearsOfExperience}
                          onChange={(event) =>
                            setAddYearsOfExperience(
                              event.target.value === ''
                                ? ''
                                : Number(event.target.value),
                            )
                          }
                          disabled={submitting}
                          required
                        >
                          <option value="" disabled>
                            {t('candidateSkills.selectExperience')}
                          </option>
                          {EXPERIENCE_OPTIONS.map((years) => (
                            <option key={years} value={years}>
                              {years}
                            </option>
                          ))}
                        </select>

                        <div className="candidate-skills-add-action">
                          <button
                            type="submit"
                            className="candidate-skills-add-button"
                            aria-label={t('candidateSkills.add')}
                            disabled={
                              submitting ||
                              !selectedSkillId ||
                              addProficiencyLevel === '' ||
                              addYearsOfExperience === ''
                            }
                          >
                            +
                          </button>
                        </div>
                      </form>
                    )}

                    {candidateSkills.length === 0 ? (
                      <p>{t('candidateSkills.empty')}</p>
                    ) : (
                      <div className="candidate-skills-table-wrapper">
                        <table className="candidate-skills-table">
                          <thead>
                            <tr>
                              <th scope="col">{t('candidateSkills.skill')}</th>
                              <th scope="col">
                                {t('candidateSkills.proficiencyShort')}
                              </th>
                              <th scope="col">
                                {t('candidateSkills.experienceShort')}
                              </th>
                              {!isDemo && (
                                <th scope="col">
                                  {t('candidateSkills.actions')}
                                </th>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {candidateSkills.map((candidateSkill) => {
                              const isSkillEditing =
                                skillEditingId === candidateSkill.id

                              return (
                                <tr key={candidateSkill.id}>
                                  <td data-label={t('candidateSkills.skill')}>
                                    <strong>{candidateSkill.skill.name}</strong>
                                  </td>

                                  <td
                                    data-label={t(
                                      'candidateSkills.proficiencyShort',
                                    )}
                                  >
                                    {isSkillEditing ? (
                                      <label className="candidate-skills-inline-field">
                                        <span className="sr-only">
                                          {t('candidateSkills.proficiency')}
                                        </span>
                                        <select
                                          value={proficiencyLevel}
                                          onChange={(event) =>
                                            setProficiencyLevel(
                                              Number(event.target.value),
                                            )
                                          }
                                          disabled={submitting}
                                        >
                                          {[1, 2, 3, 4, 5].map((level) => (
                                            <option key={level} value={level}>
                                              {level}/5
                                            </option>
                                          ))}
                                        </select>
                                      </label>
                                    ) : (
                                      `${candidateSkill.proficiencyLevel}/5`
                                    )}
                                  </td>

                                  <td
                                    data-label={t(
                                      'candidateSkills.experienceShort',
                                    )}
                                  >
                                    {isSkillEditing ? (
                                      <label className="candidate-skills-inline-field">
                                        <span className="sr-only">
                                          {t('candidateSkills.experience')}
                                        </span>
                                        <select
                                          value={yearsOfExperience}
                                          onChange={(event) =>
                                            setYearsOfExperience(
                                              Number(event.target.value),
                                            )
                                          }
                                          disabled={submitting}
                                        >
                                          {getExperienceOptions(
                                            candidateSkill.yearsOfExperience,
                                          ).map((years) => (
                                            <option key={years} value={years}>
                                              {years}
                                            </option>
                                          ))}
                                        </select>
                                      </label>
                                    ) : (
                                      <>
                                        {candidateSkill.yearsOfExperience}{' '}
                                        {t('candidateSkills.years')}
                                      </>
                                    )}
                                  </td>

                                  {!isDemo && (
                                    <td
                                      className="candidate-skills-actions-cell"
                                      data-label={t('candidateSkills.actions')}
                                    >
                                      {isSkillEditing ? (
                                        <div className="candidate-skills-edit-actions">
                                          <button
                                            type="button"
                                            className="btn btn-primary"
                                            onClick={() =>
                                              void handleUpdateSkill(
                                                candidateSkill.id,
                                              )
                                            }
                                            disabled={submitting}
                                          >
                                            {t('candidateSkills.save')}
                                          </button>
                                          <button
                                            type="button"
                                            className="btn btn-secondary"
                                            onClick={resetSkillForm}
                                            disabled={submitting}
                                          >
                                            {t('candidateSkills.cancel')}
                                          </button>
                                        </div>
                                      ) : (
                                        <div className="candidate-skills-menu-wrapper">
                                          <button
                                            type="button"
                                            className="candidate-skills-menu-trigger"
                                            aria-label={`${t('candidateSkills.actions')} ${candidateSkill.skill.name}`}
                                            aria-expanded={
                                              openSkillMenuId ===
                                              candidateSkill.id
                                            }
                                            aria-haspopup="true"
                                            onClick={() =>
                                              setOpenSkillMenuId((current) =>
                                                current === candidateSkill.id
                                                  ? null
                                                  : candidateSkill.id,
                                              )
                                            }
                                            disabled={submitting}
                                          >
                                            ...
                                          </button>

                                          {openSkillMenuId ===
                                            candidateSkill.id && (
                                            <div
                                              className="candidate-skills-menu"
                                              role="menu"
                                            >
                                              <button
                                                type="button"
                                                role="menuitem"
                                                onClick={() =>
                                                  startSkillEditing(
                                                    candidateSkill,
                                                  )
                                                }
                                              >
                                                {t('candidateSkills.edit')}
                                              </button>
                                              <button
                                                type="button"
                                                role="menuitem"
                                                className="candidate-skills-menu-delete"
                                                onClick={() => {
                                                  setOpenSkillMenuId(null)
                                                  setSkillToDelete(
                                                    candidateSkill,
                                                  )
                                                }}
                                              >
                                                {t('candidateSkills.delete')}
                                              </button>
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    </td>
                                  )}
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {activeSection !== 'translations' &&
              activeSection !== 'skills' &&
              activeSection !== 'languages' && (
                <>
                  <div className="professional-section-heading">
                    <h3>
                      {t(`professionalProfile.${activeSection}` as never)}
                    </h3>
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
                    <form
                      className="professional-form"
                      onSubmit={(event) => void saveForm(event)}
                    >
                      {renderFormFields()}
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
                          onClick={() => {
                            setFormOpen(false)
                            setEditingId(null)
                          }}
                          disabled={submitting}
                        >
                          {t('professionalProfile.cancel')}
                        </button>
                      </div>
                    </form>
                  )}

                  {!formOpen && items.length === 0 && (
                    <p className="professional-empty">
                      {t('professionalProfile.empty')}
                    </p>
                  )}

                  {!formOpen && items.length > 0 && (
                    <div className="professional-items">
                      {items.map((item) => (
                        <article className="professional-item" key={item.id}>
                          <div className="professional-item-details">
                            {renderItemDetails(
                              item as
                                WorkExperience | Education | Certification,
                            )}
                          </div>
                          {!isDemo && (
                            <div className="professional-item-actions">
                              <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() =>
                                  openEditForm(
                                    item as unknown as Record<string, unknown>,
                                  )
                                }
                              >
                                {t('professionalProfile.edit')}
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger"
                                onClick={() => void removeItem(item.id)}
                                disabled={submitting}
                              >
                                {t('professionalProfile.delete')}
                              </button>
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}

            {activeSection === 'languages' && (
              <>
                <div className="professional-section-heading">
                  <h3>{t('professionalProfile.languages' as never)}</h3>
                </div>

                {!isDemo && (
                  <form
                    className="candidate-skills-add-row"
                    onSubmit={(event) => void handleAddLanguage(event)}
                  >
                    <input
                      className="form-control"
                      type="text"
                      value={selectedLanguage}
                      placeholder={t('professionalProfile.fields.language')}
                      onChange={(event) =>
                        setSelectedLanguage(event.target.value)
                      }
                      disabled={submitting}
                      required
                    />

                    <select
                      className="form-control"
                      value={selectedProficiency}
                      onChange={(event) =>
                        setSelectedProficiency(
                          event.target.value as LanguageProficiency | '',
                        )
                      }
                      disabled={submitting}
                      required
                    >
                      <option value="">
                        {t('professionalProfile.fields.proficiency')}
                      </option>

                      {LANGUAGE_PROFICIENCIES.map((level) => (
                        <option key={level} value={level}>
                          {t(
                            `professionalProfile.proficiencyLevels.${level}` as never,
                          )}
                        </option>
                      ))}
                    </select>

                    <div className="candidate-skills-add-action">
                      <button
                        type="submit"
                        className="candidate-skills-add-button"
                        aria-label={t('professionalProfile.add')}
                        disabled={
                          submitting ||
                          !selectedLanguage.trim() ||
                          !selectedProficiency
                        }
                      >
                        +
                      </button>
                    </div>
                  </form>
                )}

                {profile.languages.length === 0 ? (
                  <p className="professional-empty">
                    {t('professionalProfile.empty')}
                  </p>
                ) : (
                  <div className="candidate-skills-table-wrapper">
                    <table className="candidate-skills-table">
                      <thead>
                        <tr>
                          <th scope="col">
                            {t('professionalProfile.fields.language')}
                          </th>
                          <th scope="col">
                            {t('professionalProfile.fields.proficiency')}
                          </th>
                          {!isDemo && (
                            <th scope="col">{t('candidateSkills.actions')}</th>
                          )}
                        </tr>
                      </thead>

                      <tbody>
                        {profile.languages.map((language) => {
                          const isLanguageEditing =
                            languageEditingId === language.id

                          return (
                            <tr key={language.id}>
                              <td
                                data-label={t(
                                  'professionalProfile.fields.language',
                                )}
                              >
                                {isLanguageEditing ? (
                                  <input
                                    className="form-control"
                                    value={editingLanguageName}
                                    onChange={(event) =>
                                      setEditingLanguageName(event.target.value)
                                    }
                                    disabled={submitting}
                                  />
                                ) : (
                                  <strong>{language.language}</strong>
                                )}
                              </td>

                              <td
                                data-label={t(
                                  'professionalProfile.fields.proficiency',
                                )}
                              >
                                {isLanguageEditing ? (
                                  <select
                                    className="form-control"
                                    value={editingLanguageProficiency}
                                    onChange={(event) =>
                                      setEditingLanguageProficiency(
                                        event.target
                                          .value as LanguageProficiency,
                                      )
                                    }
                                    disabled={submitting}
                                  >
                                    {LANGUAGE_PROFICIENCIES.map((level) => (
                                      <option key={level} value={level}>
                                        {t(
                                          `professionalProfile.proficiencyLevels.${level}` as never,
                                        )}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  t(
                                    `professionalProfile.proficiencyLevels.${language.proficiency}` as never,
                                  )
                                )}
                              </td>

                              {!isDemo && (
                                <td
                                  className="candidate-skills-actions-cell"
                                  data-label={t('candidateSkills.actions')}
                                >
                                  {isLanguageEditing ? (
                                    <div className="candidate-skills-edit-actions">
                                      <button
                                        type="button"
                                        className="btn btn-primary"
                                        onClick={() =>
                                          void handleUpdateLanguage(language.id)
                                        }
                                        disabled={submitting}
                                      >
                                        {t('candidateSkills.save')}
                                      </button>

                                      <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={resetLanguageEditing}
                                        disabled={submitting}
                                      >
                                        {t('candidateSkills.cancel')}
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="candidate-skills-menu-wrapper">
                                      <button
                                        type="button"
                                        className="candidate-skills-menu-trigger"
                                        aria-label={`${t('candidateSkills.actions')} ${language.language}`}
                                        aria-expanded={
                                          openLanguageMenuId === language.id
                                        }
                                        aria-haspopup="true"
                                        onClick={() =>
                                          setOpenLanguageMenuId((current) =>
                                            current === language.id
                                              ? null
                                              : language.id,
                                          )
                                        }
                                        disabled={submitting}
                                      >
                                        ...
                                      </button>

                                      {openLanguageMenuId === language.id && (
                                        <div
                                          className="candidate-skills-menu"
                                          role="menu"
                                        >
                                          <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() =>
                                              startLanguageEditing(language)
                                            }
                                          >
                                            {t('candidateSkills.edit')}
                                          </button>

                                          <button
                                            type="button"
                                            role="menuitem"
                                            className="candidate-skills-menu-delete"
                                            onClick={() => {
                                              setOpenLanguageMenuId(null)
                                              setLanguageToDelete(language)
                                            }}
                                          >
                                            {t('candidateSkills.delete')}
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </td>
                              )}
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {editing && (
        <div className="professional-form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={cancelEditing}
            disabled={submitting}
          >
            {t('professionalProfile.cancel')}
          </button>
        </div>
      )}

      {!isDemo && (
        <>
          <ConfirmDialog
            open={skillToDelete !== null}
            title={t('common.confirmDeleteTitle')}
            message={
              skillToDelete
                ? `${t('candidateSkills.deleteConfirmation')} ${skillToDelete.skill.name}`
                : ''
            }
            confirmLabel={t('common.delete')}
            cancelLabel={t('common.cancel')}
            onConfirm={() => void handleDeleteSkill()}
            onCancel={() => setSkillToDelete(null)}
            destructive
          />

          <ConfirmDialog
            open={languageToDelete !== null}
            title={t('common.confirmDeleteTitle')}
            message={
              languageToDelete
                ? `${t('candidateSkills.deleteConfirmation')} ${languageToDelete.language}`
                : ''
            }
            confirmLabel={t('common.delete')}
            cancelLabel={t('common.cancel')}
            onConfirm={() => void handleDeleteLanguage()}
            onCancel={() => setLanguageToDelete(null)}
            destructive
          />
        </>
      )}
    </section>
  )
}

export default ProfessionalProfileSection
