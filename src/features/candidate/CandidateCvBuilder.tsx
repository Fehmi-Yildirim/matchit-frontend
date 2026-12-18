import { useEffect, useState } from 'react'
import {
  generateCandidateCv,
  getCandidateCvBuilder,
  previewCandidateCv,
} from './candidate.api'
import { useTranslation } from '../../i18n/useTranslation'
import type {
  CvBuilderData,
  CvBuilderOptions,
  CvPreview,
  CvSectionId,
  CvTemplateId,
} from '../../types/candidateCvBuilder'
import SortableToggleList from '../../components/SortableToggleList/SortableToggleList'
import './CandidateCvBuilder.css'

const DEFAULT_SECTIONS: CvSectionId[] = [
  'summary',
  'experience',
  'education',
  'skills',
  'certifications',
  'languages',
]

function CandidateCvBuilder() {
  const { t } = useTranslation()
  const [builderData, setBuilderData] = useState<CvBuilderData | null>(null)
  const [template, setTemplate] = useState<CvTemplateId>('modern')
  const [sections, setSections] = useState<CvSectionId[]>(DEFAULT_SECTIONS)
  const [headline, setHeadline] = useState('')
  const [summary, setSummary] = useState('')
  const [summaryTitle, setSummaryTitle] = useState('')
  const [preview, setPreview] = useState<CvPreview | null>(null)
  const [loading, setLoading] = useState(true)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await getCandidateCvBuilder()

        if (!cancelled) {
          setBuilderData(data)
          setHeadline(data.profile.headline ?? '')
          setSummary(data.profile.summary ?? '')
        }
      } catch {
        if (!cancelled) {
          setError(t('cvBuilder.loadError'))
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [t])

  const defaultSummaryTitle = t('cvBuilder.sectionLabels.summary')
  const displayedSummaryTitle = summaryTitle.trim() || defaultSummaryTitle

  function getOptions(): CvBuilderOptions {
    return {
      template,
      sections,
      content: {
        headline,
        summaryTitle: displayedSummaryTitle,
        summary,
      },
    }
  }

  function handleSectionsChange(nextSections: CvSectionId[]) {
    setSections(nextSections)
    setPreview(null)
  }

  async function handlePreview() {
    setPreviewLoading(true)
    setError(null)

    try {
      const result = await previewCandidateCv(getOptions())
      setPreview(result)
    } catch {
      setError(t('cvBuilder.previewError'))
    } finally {
      setPreviewLoading(false)
    }
  }

  async function handleGenerate() {
    setGenerating(true)
    setError(null)

    try {
      const blob = await generateCandidateCv(getOptions())
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = url
      link.download = 'matchit-cv.pdf'
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch {
      setError(t('cvBuilder.generateError'))
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return <p>{t('cvBuilder.loading')}</p>
  }

  if (!builderData) {
    return <p className="cv-builder-error">{error}</p>
  }

  return (
    <section className="cv-builder">
      <div className="cv-builder-heading">
        <div>
          <h2>{t('cvBuilder.title')}</h2>
          <p>{t('cvBuilder.description')}</p>
        </div>
      </div>

      {error && (
        <p className="cv-builder-error" role="alert">
          {error}
        </p>
      )}

      <div className="cv-builder-layout">
        <div className="cv-builder-controls">
          <section className="cv-builder-panel">
            <h3>{t('cvBuilder.template')}</h3>

            <div className="cv-builder-templates">
              {builderData.templates.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={`cv-builder-template ${
                    template === item.id ? 'selected' : ''
                  }`}
                  onClick={() => {
                    setTemplate(item.id)
                    setPreview(null)
                  }}
                  aria-pressed={template === item.id}
                >
                  <span
                    className="cv-builder-template-accent"
                    style={{ backgroundColor: item.accentColor }}
                  />
                  <strong>{item.name}</strong>
                  <small>{item.id}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="cv-builder-panel">
            <h3>{t('cvBuilder.sections')}</h3>

            <SortableToggleList<CvSectionId>
              items={DEFAULT_SECTIONS}
              enabledItems={sections}
              getItemId={(section) => section}
              renderItem={(section) => t(`cvBuilder.sectionLabels.${section}`)}
              onChange={handleSectionsChange}
              ariaLabel={t('cvBuilder.sections')}
              moveUpLabel={t('cvBuilder.moveUp')}
              moveDownLabel={t('cvBuilder.moveDown')}
            />
          </section>

          <section className="cv-builder-panel">
            <h3>{t('cvBuilder.personalContent')}</h3>

            <label>
              {t('cvBuilder.headline')}
              <input
                value={headline}
                maxLength={200}
                onChange={(event) => {
                  setHeadline(event.target.value)
                  setPreview(null)
                }}
              />
            </label>

            <label>
              {t('cvBuilder.sectionLabels.summary')}
              <input
                value={summaryTitle || defaultSummaryTitle}
                maxLength={80}
                onChange={(event) => {
                  setSummaryTitle(event.target.value)
                  setPreview(null)
                }}
              />
              <textarea
                value={summary}
                rows={5}
                maxLength={5000}
                onChange={(event) => {
                  setSummary(event.target.value)
                  setPreview(null)
                }}
              />
            </label>
          </section>

          <div className="cv-builder-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void handlePreview()}
              disabled={previewLoading || sections.length === 0}
            >
              {previewLoading
                ? t('cvBuilder.previewLoading')
                : t('cvBuilder.preview')}
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleGenerate()}
              disabled={generating || sections.length === 0}
            >
              {generating ? t('cvBuilder.generating') : t('cvBuilder.download')}
            </button>
          </div>
        </div>

        <div className="cv-builder-preview">
          <h3>{t('cvBuilder.previewTitle')}</h3>

          {!preview ? (
            <div className="cv-builder-preview-empty">
              {t('cvBuilder.previewEmpty')}
            </div>
          ) : (
            <article className="cv-builder-document">
              <header>
                <h2>
                  {preview.personalInfo.firstName}{' '}
                  {preview.personalInfo.lastName}
                </h2>
                {preview.headline && <p>{preview.headline}</p>}
                <small>
                  {preview.personalInfo.email}
                  {preview.personalInfo.location
                    ? ` · ${preview.personalInfo.location}`
                    : ''}
                </small>
              </header>

              {preview.sections.map((section) => {
                if (section === 'summary') {
                  return preview.summary ? (
                    <section key={section}>
                      <h4>{preview.summaryTitle}</h4>
                      <p>{preview.summary}</p>
                    </section>
                  ) : null
                }

                if (section === 'experience') {
                  return preview.workExperiences.length ? (
                    <section key={section}>
                      <h4>{t('cvBuilder.sectionLabels.experience')}</h4>
                      {preview.workExperiences.map((item, index) => (
                        <div key={`${item.companyName}-${index}`}>
                          <strong>{item.jobTitle}</strong>
                          <p>{item.companyName}</p>
                          {item.description && <p>{item.description}</p>}
                        </div>
                      ))}
                    </section>
                  ) : null
                }

                if (section === 'education') {
                  return preview.educations.length ? (
                    <section key={section}>
                      <h4>{t('cvBuilder.sectionLabels.education')}</h4>
                      {preview.educations.map((item, index) => (
                        <div key={`${item.institutionName}-${index}`}>
                          <strong>{item.degree || item.fieldOfStudy}</strong>
                          <p>{item.institutionName}</p>
                          {item.description && <p>{item.description}</p>}
                        </div>
                      ))}
                    </section>
                  ) : null
                }

                if (section === 'skills') {
                  return preview.skills.length ? (
                    <section key={section}>
                      <h4>{t('cvBuilder.sectionLabels.skills')}</h4>
                      <p>
                        {preview.skills.map((item) => item.name).join(' · ')}
                      </p>
                    </section>
                  ) : null
                }

                if (section === 'certifications') {
                  return preview.certifications.length ? (
                    <section key={section}>
                      <h4>{t('cvBuilder.sectionLabels.certifications')}</h4>
                      {preview.certifications.map((item, index) => (
                        <p key={`${item.name}-${index}`}>
                          <strong>{item.name}</strong> —{' '}
                          {item.issuingOrganization}
                        </p>
                      ))}
                    </section>
                  ) : null
                }

                return preview.languages.length ? (
                  <section key={section}>
                    <h4>{t('cvBuilder.sectionLabels.languages')}</h4>
                    {preview.languages.map((item, index) => (
                      <p key={`${item.language}-${index}`}>
                        {item.language} — {item.proficiency}
                      </p>
                    ))}
                  </section>
                ) : null
              })}
            </article>
          )}
        </div>
      </div>
    </section>
  )
}

export default CandidateCvBuilder
