import { useEffect, useState, type ChangeEvent } from 'react'
import { apiClient } from '../../services/api/apiClient'
import { useTranslation } from '../../i18n/useTranslation'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'
import { uploadCandidateCv, deleteCandidateCv } from './candidate.api'
import type { CandidateProfile } from '../../types/candidate'
import './CandidateCvUpload.css'

interface CandidateCvUploadProps {
  candidateProfile: CandidateProfile
  isDemo: boolean
  onUploaded: (profile: CandidateProfile) => void
}

const ACCEPTED_EXTENSIONS = ['.pdf', '.doc', '.docx']

const ACCEPTED_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]

function isValidCvFile(file: File): boolean {
  const name = file.name.toLowerCase()

  const validExtension = ACCEPTED_EXTENSIONS.some((extension) =>
    name.endsWith(extension),
  )

  return (
    validExtension && (!file.type || ACCEPTED_MIME_TYPES.includes(file.type))
  )
}

export default function CandidateCvUpload({
  candidateProfile,
  isDemo,
  onUploaded,
}: CandidateCvUploadProps) {
  const { t } = useTranslation()

  const [file, setFile] = useState<File | null>(null)
  const [retentionConsent, setRetentionConsent] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [deleteSuccess, setDeleteSuccess] = useState(false)
  const [cvPreviewUrl, setCvPreviewUrl] = useState<string | null>(null)
  const [loadingCv, setLoadingCv] = useState(false)
  const [cvError, setCvError] = useState<string | null>(null)
  const hasExistingCv = Boolean(candidateProfile.cvOriginalName)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  function clearFileInput() {
    const input = document.getElementById(
      'candidate-cv-file',
    ) as HTMLInputElement | null

    if (input) input.value = ''
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0]

    setError(null)
    setSuccess(false)
    setDeleteSuccess(false)
    setFile(null)
    setRetentionConsent(false)

    if (!selectedFile) return

    if (!isValidCvFile(selectedFile)) {
      setError(t('profile.cvInvalidFile'))
      event.target.value = ''
      return
    }

    setFile(selectedFile)
  }

  async function handleUpload() {
    if (!file || !retentionConsent || uploading || deleting || isDemo) return

    setUploading(true)
    setError(null)
    setSuccess(false)
    setDeleteSuccess(false)

    try {
      const updatedProfile = await uploadCandidateCv(file, retentionConsent)

      onUploaded(updatedProfile)

      setFile(null)
      setRetentionConsent(false)
      setCvPreviewUrl(null)
      setCvError(null)
      setSuccess(true)

      clearFileInput()
    } catch {
      setError(t('profile.cvUploadError'))
    } finally {
      setUploading(false)
    }
  }

  async function handleDeleteCv() {
    if (deleting || uploading || isDemo) return

    setDeleting(true)
    setCvError(null)
    setSuccess(false)
    setDeleteSuccess(false)

    try {
      await deleteCandidateCv()

      onUploaded({
        ...candidateProfile,
        cvOriginalName: null,
        cvMimeType: null,
        cvSize: null,
        cvExpiresAt: null,
        cvRetentionConsent: false,
        cvConsentAt: null,
        cvUrl: null,
      })

      setCvPreviewUrl(null)
      setFile(null)
      setRetentionConsent(false)
      setCvError(null)
      setDeleteSuccess(true)

      clearFileInput()
    } catch {
      setCvError(t('profile.cvDeleteError'))
    } finally {
      setDeleting(false)
    }
  }

  async function handleViewCv() {
    if (loadingCv || deleting) return

    setLoadingCv(true)
    setCvError(null)

    try {
      const blob = await apiClient.getBlob('/candidates/me/cv')

      if (blob.type !== 'application/pdf') {
        setCvError(t('profile.cvPreviewOnly'))
        return
      }

      const url = URL.createObjectURL(blob)

      setCvPreviewUrl((previousUrl) => {
        if (previousUrl) URL.revokeObjectURL(previousUrl)
        return url
      })
    } catch {
      setCvError(t('profile.cvViewError'))
    } finally {
      setLoadingCv(false)
    }
  }

  async function handleDownloadCv() {
    if (deleting) return

    setCvError(null)

    try {
      const blob = await apiClient.getBlob('/candidates/me/cv')
      const url = URL.createObjectURL(blob)

      const link = document.createElement('a')
      link.href = url
      link.download = candidateProfile.cvOriginalName || 'cv'

      document.body.appendChild(link)
      link.click()
      link.remove()

      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setCvError(t('profile.cvDownloadError'))
    }
  }

  useEffect(() => {
    return () => {
      if (cvPreviewUrl) {
        URL.revokeObjectURL(cvPreviewUrl)
      }
    }
  }, [cvPreviewUrl])

  return (
    <section
      className="profile-subsection candidate-cv"
      aria-labelledby="candidate-cv-heading"
    >
      <div className="candidate-cv__header">
        <p className="profile-eyebrow">{t('profile.candidateProfile')}</p>

        <h2 id="candidate-cv-heading">{t('profile.cvTitle')}</h2>

        <p>{t('profile.cvDescription')}</p>
      </div>

      {candidateProfile.cvOriginalName && (
        <div className="candidate-cv__current">
          <div className="candidate-cv__current-info">
            <div className="candidate-cv__file-info">
              <span className="candidate-cv__label">
                {t('profile.cvCurrent')}
              </span>

              <strong>{candidateProfile.cvOriginalName}</strong>
            </div>

            <div className="candidate-cv__actions">
              {!cvPreviewUrl ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void handleViewCv()}
                  disabled={loadingCv || deleting}
                >
                  {loadingCv ? t('profile.cvLoading') : t('profile.cvView')}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setCvPreviewUrl(null)}
                  disabled={deleting}
                >
                  {t('profile.cvClose')}
                </button>
              )}

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void handleDownloadCv()}
                disabled={deleting}
              >
                {t('profile.cvDownload')}
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowDeleteDialog(true)}
                disabled={isDemo || deleting || uploading}
              >
                {deleting ? t('profile.cvDeleting') : t('profile.cvDelete')}
              </button>
            </div>
          </div>

          {cvError && (
            <p role="alert" className="candidate-cv__error">
              {cvError}
            </p>
          )}

          {cvPreviewUrl && (
            <div className="candidate-cv__preview">
              <iframe
                src={cvPreviewUrl}
                title={t('profile.cvView')}
                className="candidate-cv__preview-frame"
              />
            </div>
          )}
        </div>
      )}

      <div className="candidate-cv__upload">
        <h3>
          {hasExistingCv ? t('profile.cvReplace') : t('profile.cvSelect')}
        </h3>

        <input
          id="candidate-cv-file"
          type="file"
          accept=".pdf,.doc,.docx"
          disabled={isDemo || uploading || deleting}
          onChange={handleFileChange}
        />

        {file && <p className="candidate-cv__filename">{file.name}</p>}

        <label className="candidate-cv__consent">
          <input
            type="checkbox"
            checked={retentionConsent}
            disabled={isDemo || uploading || deleting}
            onChange={(event) => setRetentionConsent(event.target.checked)}
          />

          {t('profile.cvRetentionConsent')}
        </label>

        {error && (
          <p role="alert" className="candidate-cv__error">
            {error}
          </p>
        )}

        {success && (
          <p role="status" className="candidate-cv__success">
            {t('profile.cvUploadSuccess')}
          </p>
        )}

        {deleteSuccess && (
          <p role="status" className="candidate-cv__success">
            {t('profile.cvDeleteSuccess')}
          </p>
        )}

        <button
          type="button"
          className="btn btn-primary"
          disabled={
            isDemo || uploading || deleting || !file || !retentionConsent
          }
          onClick={() => void handleUpload()}
        >
          {uploading
            ? t('profile.cvUploading')
            : hasExistingCv
              ? t('profile.cvReplace')
              : t('profile.cvUpload')}
        </button>
      </div>
      <ConfirmDialog
        open={showDeleteDialog}
        title={t('profile.cvDeleteTitle')}
        message={t('profile.cvDeleteConfirm')}
        confirmLabel={
          deleting ? t('profile.cvDeleting') : t('profile.cvDelete')
        }
        cancelLabel={t('common.cancel')}
        destructive
        onCancel={() => {
          if (!deleting) setShowDeleteDialog(false)
        }}
        onConfirm={() => {
          if (!deleting) {
            setShowDeleteDialog(false)
            void handleDeleteCv()
          }
        }}
      />
    </section>
  )
}
