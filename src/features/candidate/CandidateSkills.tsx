import { useEffect, useId, useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'
import ErrorState from '../../components/feedback/ErrorState'
import LoadingState from '../../components/feedback/LoadingState'
import { useAuth } from '../auth/useAuth'
import { useTranslation } from '../../i18n/useTranslation'
import { ApiError } from '../../services/api/apiError'
import type {
  CandidateSkill,
  CandidateSkillInput,
  CandidateSkillUpdateInput,
  Skill,
} from '../../types/candidate'
import {
  createCandidateSkill,
  deleteCandidateSkill,
  getCandidateSkills,
  getSkills,
  updateCandidateSkill,
} from './candidate.api'
import './CandidateSkills.css'

interface CandidateSkillsProps {
  onSuccess?: (message: string) => void
}

const EXPERIENCE_OPTIONS = Array.from({ length: 31 }, (_, index) => index)

function CandidateSkills({ onSuccess }: CandidateSkillsProps) {
  const { user } = useAuth()
  const isDemo = user?.isDemo === true

  const { t } = useTranslation()
  const headingId = useId()

  const [candidateSkills, setCandidateSkills] = useState<CandidateSkill[]>([])
  const [skills, setSkills] = useState<Skill[]>([])

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  // Add skill form state
  const [selectedSkillId, setSelectedSkillId] = useState('')
  const [addProficiencyLevel, setAddProficiencyLevel] = useState<number | ''>(
    '',
  )
  const [addYearsOfExperience, setAddYearsOfExperience] = useState<number | ''>(
    '',
  )

  // Edit skill form state
  const [proficiencyLevel, setProficiencyLevel] = useState(1)
  const [yearsOfExperience, setYearsOfExperience] = useState(0)

  const [skillToDelete, setSkillToDelete] = useState<CandidateSkill | null>(
    null,
  )

  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadSkills() {
      setLoading(true)
      setError(null)

      try {
        const [candidateSkillsResult, skillsResult] = await Promise.all([
          getCandidateSkills(),
          getSkills(),
        ])

        if (!cancelled) {
          setCandidateSkills(candidateSkillsResult)
          setSkills(skillsResult)
        }
      } catch {
        if (!cancelled) {
          setError(t('candidateSkills.loadError'))
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadSkills()

    return () => {
      cancelled = true
    }
  }, [retryCount, t])

  function resetForm() {
    setProficiencyLevel(1)
    setYearsOfExperience(0)
    setEditingId(null)
  }

  function showSuccess(message: string) {
    setSuccess(message)
    setError(null)
    onSuccess?.(message)
  }

  async function handleAdd() {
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

      showSuccess(t('candidateSkills.added'))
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

  function startEditing(skill: CandidateSkill) {
    if (isDemo) return

    setEditingId(skill.id)
    setOpenMenuId(null)
    setProficiencyLevel(skill.proficiencyLevel || 1)
    setYearsOfExperience(Math.max(0, Number(skill.yearsOfExperience) || 0))
    setError(null)
    setSuccess(null)
  }

  async function handleUpdate(id: string) {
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

      resetForm()
      showSuccess(t('candidateSkills.updated'))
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

  async function handleDelete() {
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

      showSuccess(t('candidateSkills.removed'))
    } catch {
      setError(t('candidateSkills.removeError'))
    } finally {
      setSubmitting(false)
    }
  }

  const availableSkills = skills.filter(
    (skill) =>
      !candidateSkills.some(
        (candidateSkill) => candidateSkill.skillId === skill.id,
      ),
  )

  function getExperienceOptions(currentValue?: number) {
    if (
      currentValue !== undefined &&
      !EXPERIENCE_OPTIONS.includes(currentValue)
    ) {
      return [...EXPERIENCE_OPTIONS, currentValue].sort((a, b) => a - b)
    }

    return EXPERIENCE_OPTIONS
  }

  return (
    <section className="profile-section" aria-labelledby={headingId}>
      <div className="profile-section-header">
        <div>
          <p className="profile-eyebrow">{t('candidateSkills.eyebrow')}</p>
          <h2 id={headingId}>{t('candidateSkills.title')}</h2>
        </div>
      </div>

      {loading && <LoadingState message={t('candidateSkills.loading')} />}

      {!loading && error && (
        <ErrorState
          title={t('candidateSkills.unavailable')}
          message={error}
          onRetry={() => {
            setError(null)
            setRetryCount((current) => current + 1)
          }}
        />
      )}

      {!loading && success && <p role="status">{success}</p>}

      {!loading && !error && (
        <>
          {!isDemo && (
            <form
              className="candidate-skills-add-row"
              onSubmit={(event) => {
                event.preventDefault()
                void handleAdd()
              }}
            >
              <select
                aria-label={t('candidateSkills.selectSkill')}
                value={selectedSkillId}
                onChange={(event) => setSelectedSkillId(event.target.value)}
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
                    event.target.value === '' ? '' : Number(event.target.value),
                  )
                }
                disabled={submitting}
                required
              >
                <option value="" disabled>
                  {t('candidateSkills.selectProficiency')}
                </option>
                {[1, 2, 3, 4, 5].map((level) => (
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
                    event.target.value === '' ? '' : Number(event.target.value),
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
                    <th scope="col">{t('candidateSkills.proficiencyShort')}</th>
                    <th scope="col">{t('candidateSkills.experienceShort')}</th>
                    {!isDemo && (
                      <th scope="col">{t('candidateSkills.actions')}</th>
                    )}
                  </tr>
                </thead>

                <tbody>
                  {candidateSkills.map((candidateSkill) => {
                    const isEditing = editingId === candidateSkill.id

                    return (
                      <tr key={candidateSkill.id}>
                        <td data-label={t('candidateSkills.skill')}>
                          <strong>{candidateSkill.skill.name}</strong>
                        </td>

                        <td data-label={t('candidateSkills.proficiencyShort')}>
                          {isEditing ? (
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

                        <td data-label={t('candidateSkills.experienceShort')}>
                          {isEditing ? (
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
                            {isEditing ? (
                              <div className="candidate-skills-edit-actions">
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  onClick={() =>
                                    void handleUpdate(candidateSkill.id)
                                  }
                                  disabled={submitting}
                                >
                                  {t('candidateSkills.save')}
                                </button>

                                <button
                                  type="button"
                                  className="btn btn-secondary"
                                  onClick={resetForm}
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
                                    openMenuId === candidateSkill.id
                                  }
                                  aria-haspopup="true"
                                  onClick={() =>
                                    setOpenMenuId((current) =>
                                      current === candidateSkill.id
                                        ? null
                                        : candidateSkill.id,
                                    )
                                  }
                                  disabled={submitting}
                                >
                                  ...
                                </button>

                                {openMenuId === candidateSkill.id && (
                                  <div
                                    className="candidate-skills-menu"
                                    role="menu"
                                  >
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() =>
                                        startEditing(candidateSkill)
                                      }
                                    >
                                      {t('candidateSkills.edit')}
                                    </button>

                                    <button
                                      type="button"
                                      role="menuitem"
                                      className="candidate-skills-menu-delete"
                                      onClick={() => {
                                        setOpenMenuId(null)
                                        setSkillToDelete(candidateSkill)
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

      {!isDemo && (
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
          onConfirm={() => void handleDelete()}
          onCancel={() => setSkillToDelete(null)}
          destructive
        />
      )}
    </section>
  )
}

export default CandidateSkills
