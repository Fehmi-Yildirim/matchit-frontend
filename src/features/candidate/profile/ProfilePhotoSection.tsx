import { useEffect, useRef, useState } from 'react'
import {
  deleteCandidatePhoto,
  getCandidatePhoto,
  uploadCandidatePhoto,
} from '../candidate.api'
import type { CandidateProfile } from '../../../types/candidate'
import { useTranslation } from '../../../i18n/useTranslation'
import { ApiError } from '../../../services/api/apiError'

interface ProfilePhotoSectionProps {
  candidateProfile: CandidateProfile
  isDemo: boolean
  onUpdated: (profile: CandidateProfile) => void
}

function ProfilePhotoSection({
  candidateProfile,
  isDemo,
  onUpdated,
}: ProfilePhotoSectionProps) {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [expanded, setExpanded] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [photoSrc, setPhotoSrc] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const isBusy = uploading || deleting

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
    if (!file || isDemo || isBusy) return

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
    setExpanded(true)

    try {
      const result = await uploadCandidatePhoto(file)

      onUpdated({
        ...candidateProfile,
        photoUrl: result.photoUrl,
      })

      setSuccess(t('profile.photoUploaded'))
    } catch (caught) {
      console.error('Failed to upload candidate profile photo:', caught)

      if (caught instanceof ApiError) {
        console.error('Photo upload API error:', {
          status: caught.status,
          message: caught.message,
          details: caught.details,
        })

        if (caught.status === 400) {
          setError(t('profile.photoInvalidType'))
        } else {
          setError(t('profile.photoUploadError'))
        }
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
    if (isDemo || !candidateProfile.photoUrl || isBusy) return

    setError(null)
    setSuccess(null)
    setDeleting(true)
    setExpanded(true)

    try {
      await deleteCandidatePhoto()

      onUpdated({
        ...candidateProfile,
        photoUrl: null,
      })

      setPhotoSrc(null)
      setSuccess(t('profile.photoDeleted'))
    } catch (caught) {
      console.error('Failed to delete candidate profile photo:', caught)

      if (caught instanceof ApiError) {
        console.error('Photo deletion API error:', {
          status: caught.status,
          message: caught.message,
          details: caught.details,
        })
      }

      setError(t('profile.photoDeleteError'))
    } finally {
      setDeleting(false)
    }
  }

  function toggleExpanded() {
    if (isBusy) return

    setExpanded((current) => !current)
  }

  return (
    <section className="profile-section">
      <div className="profile-section-header profile-section-header-actions">
        <button
          type="button"
          className="profile-section-toggle"
          aria-expanded={expanded}
          aria-controls="profile-photo-content"
          onClick={toggleExpanded}
          disabled={isBusy}
        >
          <h2>{t('profile.profilePhoto')}</h2>

          <span
            className={`profile-section-chevron${expanded ? ' is-open' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {expanded && (
        <div id="profile-photo-content">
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
                  disabled={isDemo || isBusy}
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
                  disabled={isDemo || isBusy}
                >
                  {deleting ? t('common.saving') : t('profile.deletePhoto')}
                </button>
              )}

              {!candidateProfile.photoUrl && (
                <p className="candidate-photo-hint">
                  {t('profile.photoRequirements')}
                </p>
              )}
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
        </div>
      )}
    </section>
  )
}

export default ProfilePhotoSection
