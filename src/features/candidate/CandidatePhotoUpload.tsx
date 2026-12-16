import { useEffect, useRef, useState } from 'react'
import {
  deleteCandidatePhoto,
  getCandidatePhoto,
  uploadCandidatePhoto,
} from './candidate.api'
import type { CandidateProfile } from '../../types/candidate'
import { useTranslation } from '../../i18n/useTranslation'
import { ApiError } from '../../services/api/apiError'
import './CandidatePhotoUpload.css'

interface CandidatePhotoUploadProps {
  candidateProfile: CandidateProfile
  isDemo: boolean
  onUpdated: (profile: CandidateProfile) => void
}

function CandidatePhotoUpload({
  candidateProfile,
  isDemo,
  onUpdated,
}: CandidatePhotoUploadProps) {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [photoSrc, setPhotoSrc] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null

    if (!candidateProfile.photoUrl) {
      setPhotoSrc(null)
      return
    }

    async function loadPhoto() {
      try {
        const blob = await getCandidatePhoto()

        if (cancelled) return

        objectUrl = URL.createObjectURL(blob)

        setPhotoSrc((previousUrl) => {
          if (previousUrl) {
            URL.revokeObjectURL(previousUrl)
          }

          return objectUrl
        })
      } catch {
        // Keep the previously loaded photo if loading fails temporarily.
      }
    }

    void loadPhoto()

    return () => {
      cancelled = true

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [candidateProfile.photoUrl])

  async function handleUpload(file?: File) {
    if (!file || isDemo || uploading || deleting) return

    setError(null)
    setSuccess(null)

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

    if (!allowedTypes.includes(file.type)) {
      setError(t('profile.photoInvalidType'))
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError(t('profile.photoTooLarge'))
      return
    }

    setUploading(true)

    try {
      const result = await uploadCandidatePhoto(file)

      onUpdated({
        ...candidateProfile,
        photoUrl: result.photoUrl,
      })

      setSuccess(t('profile.photoUploaded'))
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 400) {
        setError(t('profile.photoInvalidType'))
      } else {
        setError(t('profile.photoUploadError'))
      }
    } finally {
      setUploading(false)

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  async function handleDelete() {
    if (isDemo || !candidateProfile.photoUrl || uploading || deleting) return

    setError(null)
    setSuccess(null)
    setDeleting(true)

    try {
      await deleteCandidatePhoto()

      onUpdated({
        ...candidateProfile,
        photoUrl: null,
      })

      setPhotoSrc(null)
      setSuccess(t('profile.photoDeleted'))
    } catch {
      setError(t('profile.photoDeleteError'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className="candidate-photo">
      <div className="candidate-photo-header">
        <div>
          <h3>{t('profile.profilePhoto')}</h3>
        </div>
      </div>

      <div className="candidate-photo-content">
        <div className="candidate-photo-preview">
          {photoSrc ? (
            <img
              src={photoSrc}
              alt={t('profile.profilePhoto')}
              className="candidate-photo-image"
            />
          ) : (
            <div className="candidate-photo-placeholder" aria-hidden="true">
              {t('profile.noPhoto')}
            </div>
          )}
        </div>

        <div className="candidate-photo-actions">
          <label className="btn btn-secondary candidate-photo-upload">
            {uploading ? t('common.saving') : t('profile.uploadPhoto')}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={isDemo || uploading || deleting}
              onChange={(event) => {
                void handleUpload(event.target.files?.[0])
              }}
            />
          </label>

          {candidateProfile.photoUrl && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void handleDelete()}
              disabled={isDemo || uploading || deleting}
            >
              {deleting ? t('common.saving') : t('profile.deletePhoto')}
            </button>
          )}

          <p className="candidate-photo-hint">
            {t('profile.photoRequirements')}
          </p>
        </div>
      </div>

      {error && (
        <p
          className="candidate-photo-message candidate-photo-error"
          role="alert"
        >
          {error}
        </p>
      )}

      {success && (
        <p className="candidate-photo-message" role="status">
          {success}
        </p>
      )}
    </section>
  )
}

export default CandidatePhotoUpload
