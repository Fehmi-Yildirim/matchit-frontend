import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { Mail, MapPin } from 'lucide-react'
import {
  generateCandidateCv,
  getCandidateCvBuilder,
  getCandidatePhoto,
  previewCandidateCv,
} from './candidate.api'
import { useTranslation } from '../../i18n/useTranslation'
import type {
  CvBuilderData,
  CvBuilderOptions,
  CvPreview,
  CvSectionId,
  CvTemplate,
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

type CvBuilderListItem = 'employmentType' | 'photo' | CvSectionId

const DEFAULT_BUILDER_ITEMS: CvBuilderListItem[] = [
  'employmentType',
  'photo',
  ...DEFAULT_SECTIONS,
]

const DEFAULT_ENABLED_ITEMS: CvBuilderListItem[] = [
  'photo',
  ...DEFAULT_SECTIONS,
]

function CandidateCvBuilder() {
  const { t, language } = useTranslation()

  const [builderData, setBuilderData] = useState<CvBuilderData | null>(null)
  const [template, setTemplate] = useState<CvTemplateId>('modern')
  const [builderItemsOrder, setBuilderItemsOrder] = useState<
    CvBuilderListItem[]
  >(DEFAULT_BUILDER_ITEMS)
  const [enabledBuilderItems, setEnabledBuilderItems] = useState<
    CvBuilderListItem[]
  >(DEFAULT_ENABLED_ITEMS)
  const [headline, setHeadline] = useState('')
  const [summary, setSummary] = useState('')
  const [summaryTitle, setSummaryTitle] = useState('')
  const [preview, setPreview] = useState<CvPreview | null>(null)
  const [photoObjectUrl, setPhotoObjectUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const sections = useMemo(
    () =>
      enabledBuilderItems.filter(
        (item): item is CvSectionId =>
          item !== 'employmentType' && item !== 'photo',
      ),
    [enabledBuilderItems],
  )

  const includePhoto = enabledBuilderItems.includes('photo')
  const includeEmploymentType = enabledBuilderItems.includes('employmentType')

  const contactDetails = preview
    ? [
        {
          type: 'email',
          value: preview.personalInfo.email,
          Icon: Mail,
        },
        {
          type: 'location',
          value: preview.personalInfo.location,
          Icon: MapPin,
        },
      ].filter((detail) => Boolean(detail.value))
    : []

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

  useEffect(() => {
    if (!builderData?.profile.photoUrl) {
      setPhotoObjectUrl(null)
      return
    }

    let cancelled = false
    let objectUrl: string | null = null

    async function loadPhoto() {
      try {
        const blob = await getCandidatePhoto()

        if (cancelled) return

        objectUrl = URL.createObjectURL(blob)
        setPhotoObjectUrl(objectUrl)
      } catch {
        if (!cancelled) {
          setPhotoObjectUrl(null)
        }
      }
    }

    void loadPhoto()

    return () => {
      cancelled = true

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [builderData?.profile.photoUrl])

  const defaultSummaryTitle = t('cvBuilder.sectionLabels.summary')
  const displayedSummaryTitle = summaryTitle.trim() || defaultSummaryTitle

  const getOptions = useCallback((): CvBuilderOptions => {
    return {
      template,
      sections,
      includePhoto,
      includeEmploymentType,
      content: {
        headline,
        summaryTitle: displayedSummaryTitle,
        summary,
      },
    }
  }, [
    template,
    sections,
    includePhoto,
    includeEmploymentType,
    headline,
    displayedSummaryTitle,
    summary,
  ])

  useEffect(() => {
    if (!builderData) return

    if (sections.length === 0) {
      setPreview(null)
      setPreviewLoading(false)
      return
    }

    let cancelled = false

    const timeoutId = window.setTimeout(async () => {
      setPreviewLoading(true)
      setError(null)

      try {
        const result = await previewCandidateCv(getOptions())

        if (!cancelled) {
          setPreview(result)
        }
      } catch {
        if (!cancelled) {
          setError(t('cvBuilder.previewError'))
        }
      } finally {
        if (!cancelled) {
          setPreviewLoading(false)
        }
      }
    }, 300)

    return () => {
      cancelled = true
      window.clearTimeout(timeoutId)
    }
  }, [builderData, getOptions, sections.length, t])

  function handleBuilderItemsChange(nextItems: CvBuilderListItem[]) {
    setEnabledBuilderItems(nextItems)
  }

  function handleBuilderItemsOrderChange(nextItems: CvBuilderListItem[]) {
    setBuilderItemsOrder(nextItems)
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

  function renderSectionContent(section: CvSectionId, data: CvPreview) {
    if (section === 'summary') {
      return data.summary ? <p>{data.summary}</p> : null
    }

    if (section === 'experience') {
      return data.workExperiences.length
        ? data.workExperiences.map((item, index) => {
            const period = [
              formatDate(item.startDate, language),
              item.isCurrent
                ? t('professionalProfile.present')
                : formatDate(item.endDate, language),
            ]
              .filter(Boolean)
              .join(' - ')

            const details = [
              data.includeEmploymentType !== false
                ? formatEmploymentType(item.employmentType, t)
                : '',
              period,
            ]
              .filter(Boolean)
              .join(' | ')

            return (
              <div
                className="cv-preview-item cv-preview-item-experience"
                key={`${item.companyName}-${index}`}
              >
                <p className="cv-experience-heading">
                  <strong>
                    {[item.jobTitle, item.companyName]
                      .filter(Boolean)
                      .join(' - ')}
                  </strong>
                  {details && <span> | {details}</span>}
                </p>

                {item.description && (
                  <p className="cv-preview-item-description">
                    {item.description}
                  </p>
                )}
              </div>
            )
          })
        : null
    }

    if (section === 'education') {
      return data.educations.length
        ? data.educations.map((item, index) => {
            const qualification = [item.degree, item.fieldOfStudy]
              .filter(Boolean)
              .join(' - ')

            const period = [
              formatDate(item.startDate, language),
              formatDate(item.endDate, language),
            ]
              .filter(Boolean)
              .join(' - ')

            const details = [qualification, period].filter(Boolean).join(' | ')

            return (
              <div
                className="cv-preview-item cv-preview-item-education"
                key={`${item.institutionName}-${index}`}
              >
                <strong>{item.institutionName}</strong>
                {details && <p>{details}</p>}
                {item.description && (
                  <p className="cv-preview-item-description">
                    {item.description}
                  </p>
                )}
              </div>
            )
          })
        : null
    }

    if (section === 'skills') {
      return data.skills.length ? (
        <p>{data.skills.map((item) => item.name).join(' • ')}</p>
      ) : null
    }

    if (section === 'certifications') {
      const certifications = data.certifications.filter(
        (item) =>
          item.name ||
          item.issuingOrganization ||
          item.issueDate ||
          item.expirationDate ||
          item.credentialId ||
          item.credentialUrl,
      )

      return certifications.length
        ? certifications.map((item, index) => {
            const details = [
              item.issuingOrganization,
              item.issueDate ? formatDate(item.issueDate, language) : '',
            ]
              .filter(Boolean)
              .join(' | ')

            return (
              <div
                className="cv-preview-item cv-preview-item-certification"
                key={`${item.name}-${index}`}
              >
                {item.name && <strong>{item.name}</strong>}

                {details && <p>{details}</p>}

                {item.expirationDate && (
                  <p className="cv-preview-muted">
                    {t('cvBuilder.expires')}:{' '}
                    {formatDate(item.expirationDate, language)}
                  </p>
                )}

                {item.credentialId && (
                  <p className="cv-preview-muted">
                    {t('professionalProfile.fields.credentialId')}:{' '}
                    {item.credentialId}
                  </p>
                )}

                {item.credentialUrl && (
                  <p className="cv-preview-muted">
                    {t('professionalProfile.fields.credentialUrl')}:{' '}
                    {item.credentialUrl}
                  </p>
                )}
              </div>
            )
          })
        : null
    }

    return data.languages.length ? (
      <p>
        {data.languages
          .map((item) =>
            item.proficiency
              ? `${item.language} (${item.proficiency})`
              : item.language,
          )
          .join(' • ')}
      </p>
    ) : null
  }

  function renderDocumentSection(
    section: CvSectionId,
    data: CvPreview,
    selectedTemplate: CvTemplate,
  ) {
    const content = renderSectionContent(section, data)

    if (!content) return null

    const heading =
      section === 'summary'
        ? data.summaryTitle
        : t(`cvBuilder.sectionLabels.${section}`)

    return (
      <section
        className={`cv-preview-section ${
          selectedTemplate.showSectionDivider ? 'with-divider' : ''
        }`}
        key={section}
      >
        <h4
          className={
            selectedTemplate.sectionHeadingStyle === 'uppercase'
              ? 'uppercase'
              : ''
          }
        >
          {heading}
        </h4>
        {content}
      </section>
    )
  }

  if (loading) {
    return <p>{t('cvBuilder.loading')}</p>
  }

  if (!builderData) {
    return <p className="cv-builder-error">{error}</p>
  }

  const selectedTemplate =
    preview?.template ??
    builderData.templates.find((item) => item.id === template) ??
    builderData.templates[0]

  const isTwoColumn = selectedTemplate.layout === 'two-column'
  const isProfessional = selectedTemplate.id === 'professional'
  const hasPhoto = Boolean(builderData.profile.photoUrl)
  const layout = selectedTemplate.layoutConfig

  const showPhoto =
    includePhoto && Boolean(photoObjectUrl) && Boolean(preview?.includePhoto)

  const listItems = hasPhoto
    ? builderItemsOrder
    : builderItemsOrder.filter((item) => item !== 'photo')

  const enabledListItems = hasPhoto
    ? enabledBuilderItems
    : enabledBuilderItems.filter((item) => item !== 'photo')

  const documentStyle = {
    '--cv-accent': selectedTemplate.accentColor,
    '--cv-font-size': `${selectedTemplate.fontSize}px`,
    '--cv-header-font-size': `${selectedTemplate.headerFontSize}px`,
    '--cv-page-width': `${layout.page.width}px`,
    '--cv-page-height': `${layout.page.height}px`,
    '--cv-page-margin-top': `${layout.page.marginTop}px`,
    '--cv-page-margin-right': `${layout.page.marginRight}px`,
    '--cv-page-margin-bottom': `${layout.page.marginBottom}px`,
    '--cv-page-margin-left': `${layout.page.marginLeft}px`,
    '--cv-sidebar-width': `${layout.columns.sidebarWidth}px`,
    '--cv-column-gap': `${layout.columns.gap}px`,
    '--cv-photo-size': `${layout.photo.size}px`,
    '--cv-photo-border-width': `${layout.photo.borderWidth}px`,
    '--cv-photo-border-color': layout.photo.borderColor,
    '--cv-sidebar-top': `${layout.photo.sidebarTop}px`,
    '--cv-sidebar-offset-x': `${layout.photo.sidebarOffsetX}px`,
    '--cv-sidebar-gap': `${layout.photo.sidebarGap}px`,
    '--cv-section-heading-size': `${layout.typography.sectionHeadingSize}px`,
    '--cv-item-heading-size': `${layout.typography.itemHeadingSize}px`,
    '--cv-metadata-size': `${layout.typography.metadataSize}px`,
    '--cv-sidebar-heading-size': `${layout.typography.sidebarHeadingSize}px`,
    '--cv-sidebar-body-size': `${layout.typography.sidebarBodySize}px`,
    '--cv-sidebar-email-size': `${layout.typography.sidebarEmailSize}px`,
    '--cv-line-gap': `${layout.typography.lineGap}px`,
    '--cv-section-before': `${layout.spacing.sectionBefore}rem`,
    '--cv-section-after-divider': `${layout.spacing.sectionAfterDivider}rem`,
    '--cv-section-after-heading': `${layout.spacing.sectionAfterHeading}rem`,
    '--cv-item-description-before': `${layout.spacing.itemDescriptionBefore}px`,
    '--cv-experience-item-after': `${layout.spacing.experienceItemAfter}px`,
    '--cv-education-item-after': `${layout.spacing.educationItemAfter}rem`,
    '--cv-certification-item-after': `${layout.spacing.certificationItemAfter}rem`,
    '--cv-contact-icon-size': `${layout.contact.iconSize}px`,
    '--cv-contact-icon-gap': `${layout.contact.iconGap}px`,
    fontFamily:
      selectedTemplate.fontFamily === 'Times-Roman'
        ? 'Times New Roman, serif'
        : 'Helvetica, Arial, sans-serif',
  } as CSSProperties & Record<`--${string}`, string>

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
                  onClick={() => setTemplate(item.id)}
                  aria-pressed={template === item.id}
                >
                  <span
                    className={`cv-builder-template-preview ${item.layout} ${item.id}`}
                    aria-hidden="true"
                  >
                    <span className="template-preview-header">
                      <span
                        className="template-preview-accent"
                        style={{ backgroundColor: item.accentColor }}
                      />
                      <span className="template-preview-title" />
                      <span className="template-preview-subtitle" />
                    </span>

                    <span className="template-preview-body">
                      {item.layout === 'two-column' && (
                        <span
                          className="template-preview-sidebar"
                          style={{ backgroundColor: item.accentColor }}
                        >
                          <span />
                          <span />
                          <span />
                        </span>
                      )}

                      <span className="template-preview-content">
                        <span />
                        <span />
                        <span />
                        <span />
                        <span />
                      </span>
                    </span>
                  </span>

                  <strong>{item.name}</strong>
                  <small>{item.id}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="cv-builder-panel">
            <h3>{t('cvBuilder.sections')}</h3>

            {!hasPhoto && (
              <p className="cv-builder-photo-hint">
                {t('cvBuilder.noPhotoAvailable')}
              </p>
            )}

            <SortableToggleList<CvBuilderListItem>
              items={listItems}
              enabledItems={enabledListItems}
              getItemId={(item) => item}
              renderItem={(item) => {
                if (item === 'employmentType') {
                  return t('cvBuilder.includeEmploymentType')
                }

                if (item === 'photo') {
                  return t('cvBuilder.includePhoto')
                }

                return t(`cvBuilder.sectionLabels.${item}`)
              }}
              onChange={handleBuilderItemsChange}
              onItemsOrderChange={handleBuilderItemsOrderChange}
              preserveItemOrder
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
                onChange={(event) => setHeadline(event.target.value)}
              />
            </label>

            <label>
              {t('cvBuilder.sectionLabels.summary')}
              <input
                value={summaryTitle || defaultSummaryTitle}
                maxLength={80}
                onChange={(event) => setSummaryTitle(event.target.value)}
              />
              <textarea
                value={summary}
                rows={5}
                maxLength={5000}
                onChange={(event) => setSummary(event.target.value)}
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

          {previewLoading && <p>{t('cvBuilder.previewLoading')}</p>}

          {!preview ? (
            <div className="cv-builder-preview-empty">
              {t('cvBuilder.previewEmpty')}
            </div>
          ) : (
            <article
              className={`cv-builder-document cv-template-${selectedTemplate.id} ${
                isTwoColumn ? 'two-column' : 'single-column'
              }`}
              style={documentStyle}
            >
              {isTwoColumn && (
                <aside className="cv-preview-sidebar">
                  {showPhoto && photoObjectUrl && (
                    <img
                      className="cv-preview-photo"
                      src={photoObjectUrl}
                      alt={t('cvBuilder.candidatePhotoAlt')}
                    />
                  )}

                  <h4>{t('cvBuilder.contact')}</h4>

                  <div className="cv-preview-contact">
                    {contactDetails.map(({ type, value, Icon }) => (
                      <p key={type}>
                        <Icon
                          className="cv-contact-icon"
                          size={layout.contact.iconSize}
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                        <span>{value}</span>
                      </p>
                    ))}
                  </div>

                  {isProfessional && (
                    <>
                      {preview.sections.includes('skills') &&
                        preview.skills.length > 0 && (
                          <div className="cv-preview-sidebar-section">
                            <h4>{t('cvBuilder.sectionLabels.skills')}</h4>
                            {preview.skills.map((item) => (
                              <p key={item.name}>{item.name}</p>
                            ))}
                          </div>
                        )}

                      {preview.sections.includes('certifications') &&
                        preview.certifications.length > 0 && (
                          <div className="cv-preview-sidebar-section">
                            <h4>
                              {t('cvBuilder.sectionLabels.certifications')}
                            </h4>
                            {preview.certifications.map((item, index) => (
                              <p key={`${item.name}-${index}`}>{item.name}</p>
                            ))}
                          </div>
                        )}

                      {preview.sections.includes('languages') &&
                        preview.languages.length > 0 && (
                          <div className="cv-preview-sidebar-section">
                            <h4>{t('cvBuilder.sectionLabels.languages')}</h4>
                            {preview.languages.map((item, index) => (
                              <p key={`${item.language}-${index}`}>
                                {item.proficiency
                                  ? `${item.language} (${item.proficiency})`
                                  : item.language}
                              </p>
                            ))}
                          </div>
                        )}
                    </>
                  )}
                </aside>
              )}

              <div className="cv-preview-main">
                <header
                  className={`cv-preview-header ${
                    showPhoto && !isTwoColumn
                      ? 'cv-preview-header-with-photo'
                      : ''
                  }`}
                  style={{ textAlign: selectedTemplate.headerAlignment }}
                >
                  <div className="cv-preview-header-content">
                    <h2>
                      {preview.personalInfo.firstName}{' '}
                      {preview.personalInfo.lastName}
                    </h2>

                    {preview.headline && <p>{preview.headline}</p>}

                    {!isTwoColumn && (
                      <div
                        className={`cv-preview-contact cv-preview-contact-inline cv-preview-contact-align-${selectedTemplate.headerAlignment}`}
                      >
                        {contactDetails.map(({ type, value, Icon }) => (
                          <span key={type}>
                            <Icon
                              className="cv-contact-icon"
                              size={layout.contact.iconSize}
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                            {value}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {showPhoto && !isTwoColumn && photoObjectUrl && (
                    <img
                      className="cv-preview-photo"
                      src={photoObjectUrl}
                      alt={t('cvBuilder.candidatePhotoAlt')}
                    />
                  )}
                </header>

                {preview.sections.map((section) => {
                  if (
                    isProfessional &&
                    ['skills', 'certifications', 'languages'].includes(section)
                  ) {
                    return null
                  }

                  return renderDocumentSection(
                    section,
                    preview,
                    selectedTemplate,
                  )
                })}
              </div>
            </article>
          )}
        </div>
      </div>
    </section>
  )
}

function formatDate(value?: string | null, language: string = 'en') {
  if (!value) return ''

  return new Date(value).toLocaleDateString(
    language === 'nl' ? 'nl-NL' : 'en-GB',
    {
      month: 'short',
      year: 'numeric',
    },
  )
}

function formatEmploymentType(
  value: string | null | undefined,
  getTranslation: (
    key: Parameters<ReturnType<typeof useTranslation>['t']>[0],
  ) => string,
) {
  if (!value) return ''

  const key = `professionalProfile.employmentTypes.${value}` as Parameters<
    ReturnType<typeof useTranslation>['t']
  >[0]

  const translated = getTranslation(key)

  return translated === key ? value.replaceAll('_', ' ') : translated
}

export default CandidateCvBuilder
