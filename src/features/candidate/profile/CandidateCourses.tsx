import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from '../../../i18n/useTranslation'
import { apiClient } from '../../../services/api/apiClient'

type Locale = 'nl' | 'en'

interface CourseTranslation {
  id: string
  locale: Locale
  name: string
  institution: string | null
  description: string | null
}

interface CandidateCourse {
  id: string
  createdAt: string
  updatedAt: string
  translations: CourseTranslation[]
}

interface CourseForm {
  name: string
  institution: string
  description: string
}

const emptyForm: CourseForm = {
  name: '',
  institution: '',
  description: '',
}

function CandidateCourses() {
  const { t, language } = useTranslation()
  const activeLocale: Locale = language === 'en' ? 'en' : 'nl'

  const [courses, setCourses] = useState<CandidateCourse[]>([])
  const [form, setForm] = useState<CourseForm>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadCourses = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const result = await apiClient.get<CandidateCourse[]>(
        '/candidates/me/courses',
      )
      setCourses(result)
    } catch {
      setError(t('professionalProfile.errors.load'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    void loadCourses()
  }, [loadCourses])

  function openCreateForm() {
    setEditingId(null)
    setForm({ ...emptyForm })
    setFormOpen(true)
    setError(null)
  }

  function openEditForm(course: CandidateCourse) {
    const translation = course.translations.find(
      (item) => item.locale === activeLocale,
    )

    setEditingId(course.id)
    setForm({
      name: translation?.name ?? '',
      institution: translation?.institution ?? '',
      description: translation?.description ?? '',
    })
    setFormOpen(true)
    setError(null)
  }

  function updateField(name: keyof CourseForm, value: string) {
    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  async function saveCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (submitting) return

    setSubmitting(true)
    setError(null)

    try {
      const existingCourse = editingId
        ? courses.find((course) => course.id === editingId)
        : undefined

      const translations = existingCourse
        ? existingCourse.translations.filter(
            (translation) => translation.locale !== activeLocale,
          )
        : []

      translations.push({
        locale: activeLocale,
        name: form.name.trim(),
        institution: form.institution.trim() || null,
        description: form.description.trim() || null,
      } as CourseTranslation)

      const payload = { translations }

      if (editingId) {
        await apiClient.patch(`/candidates/me/courses/${editingId}`, payload)
      } else {
        await apiClient.post('/candidates/me/courses', payload)
      }

      await loadCourses()
      setFormOpen(false)
      setEditingId(null)
      setForm({ ...emptyForm })
    } catch {
      setError(t('professionalProfile.errors.save'))
    } finally {
      setSubmitting(false)
    }
  }

  async function deleteCourse(id: string) {
    if (submitting) return

    if (!window.confirm(t('professionalProfile.confirmDelete'))) {
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      await apiClient.delete(`/candidates/me/courses/${id}`)
      await loadCourses()
    } catch {
      setError(t('professionalProfile.errors.delete'))
    } finally {
      setSubmitting(false)
    }
  }

  function cancelForm() {
    setFormOpen(false)
    setEditingId(null)
    setForm({ ...emptyForm })
    setError(null)
  }

  return (
    <section className="professional-section">
      <div className="professional-section-heading">
        <h3>{t('professionalProfile.courses')}</h3>

        {!formOpen && (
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

      {formOpen && (
        <form className="professional-form" onSubmit={saveCourse}>
          <label className="professional-field">
            <span>{t('professionalProfile.fields.courseName')}</span>
            <input
              className="form-control"
              type="text"
              maxLength={150}
              required
              value={form.name}
              onChange={(event) => updateField('name', event.target.value)}
            />
          </label>

          <label className="professional-field">
            <span>{t('professionalProfile.fields.courseInstitution')}</span>
            <input
              className="form-control"
              type="text"
              maxLength={150}
              value={form.institution}
              onChange={(event) =>
                updateField('institution', event.target.value)
              }
            />
          </label>

          <label className="professional-field">
            <span>{t('professionalProfile.fields.courseDescription')}</span>
            <textarea
              className="form-control"
              rows={4}
              maxLength={2000}
              value={form.description}
              onChange={(event) =>
                updateField('description', event.target.value)
              }
            />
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
              onClick={cancelForm}
              disabled={submitting}
            >
              {t('professionalProfile.cancel')}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p>{t('common.loading')}</p>
      ) : courses.length === 0 ? (
        <p className="professional-empty">{t('professionalProfile.empty')}</p>
      ) : (
        <div className="professional-items">
          {courses.map((course) => {
            const translation = course.translations.find(
              (item) => item.locale === activeLocale,
            )

            if (!translation) return null

            return (
              <article className="professional-item" key={course.id}>
                <div className="professional-item-details">
                  <h4>{translation.name}</h4>

                  {translation.institution && <p>{translation.institution}</p>}

                  {translation.description && <p>{translation.description}</p>}
                </div>

                <div className="professional-item-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => openEditForm(course)}
                    disabled={submitting}
                  >
                    {t('professionalProfile.edit')}
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => void deleteCourse(course.id)}
                    disabled={submitting}
                  >
                    {t('professionalProfile.delete')}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default CandidateCourses
