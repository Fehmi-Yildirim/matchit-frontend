import { apiClient } from '../../services/api/apiClient'
import type {
  CandidateProfile,
  CandidateProfileInput,
  CandidateSkill,
  CandidateSkillInput,
  CandidateSkillUpdateInput,
  Skill,
  CandidateProfessionalProfile,
  WorkExperience,
  WorkExperienceInput,
  Education,
  EducationInput,
  Certification,
  CertificationInput,
  CandidateLanguage,
  CandidateLanguageInput,
} from '../../types/candidate'
import type {
  CvBuilderData,
  CvBuilderOptions,
  CvPreview,
} from '../../types/candidateCvBuilder'

// Profile translations

type ProfileTranslationLocale = 'nl' | 'en'

export type CandidateProfileTranslation = {
  id: string
  candidateId: string
  locale: ProfileTranslationLocale
  headline: string | null
  summary: string | null
  competencies: string[]
  interests: string[]
  createdAt: string
  updatedAt: string
}

export type CandidateProfileTranslationInput = {
  headline?: string
  summary?: string
  competencies?: string[]
  interests?: string[]
}

export function getCandidateProfileTranslations(): Promise<
  CandidateProfileTranslation[]
> {
  return apiClient.get<CandidateProfileTranslation[]>(
    '/candidates/me/profile-translations',
  )
}

export function saveCandidateProfileTranslation(
  locale: ProfileTranslationLocale,
  input: CandidateProfileTranslationInput,
): Promise<CandidateProfileTranslation> {
  return apiClient.put<CandidateProfileTranslation>(
    `/candidates/me/profile-translations/${locale}`,
    {
      ...input,
      locale,
    },
  )
}

export function deleteCandidateProfileTranslation(
  locale: ProfileTranslationLocale,
): Promise<{ message: string }> {
  return apiClient.delete<{ message: string }>(
    `/candidates/me/profile-translations/${locale}`,
  )
}

// Candidate profile

export function getCandidateProfile(): Promise<CandidateProfile> {
  return apiClient.get<CandidateProfile>('/candidates/me')
}

export function createCandidateProfile(
  input: CandidateProfileInput,
): Promise<CandidateProfile> {
  return apiClient.post<CandidateProfile>('/candidates', input)
}

export function updateCandidateProfile(
  input: CandidateProfileInput,
): Promise<CandidateProfile> {
  return apiClient.patch<CandidateProfile>('/candidates/me', input)
}

// Profile photo

export function uploadCandidatePhoto(
  file: File,
): Promise<{ message: string; photoUrl: string | null }> {
  const formData = new FormData()
  formData.append('photo', file)

  return apiClient.post<{ message: string; photoUrl: string | null }>(
    '/candidates/me/photo',
    formData,
  )
}

export function getCandidatePhoto(): Promise<Blob> {
  return apiClient.getBlob('/candidates/me/photo')
}

export function deleteCandidatePhoto(): Promise<{ message: string }> {
  return apiClient.delete<{ message: string }>('/candidates/me/photo')
}

// CV

export function uploadCandidateCv(
  file: File,
  retentionConsent: boolean,
): Promise<CandidateProfile> {
  const formData = new FormData()
  formData.append('cv', file)
  formData.append('cvRetentionConsent', String(retentionConsent))

  return apiClient.post<CandidateProfile>('/candidates/me/cv', formData)
}

export function deleteCandidateCv(): Promise<{ message: string }> {
  return apiClient.delete<{ message: string }>('/candidates/me/cv')
}

// Skills

export function getCandidateSkills(): Promise<CandidateSkill[]> {
  return apiClient.get<CandidateSkill[]>('/candidates/me/skills')
}

export function createCandidateSkill(
  input: CandidateSkillInput,
): Promise<CandidateSkill> {
  return apiClient.post<CandidateSkill>('/candidates/me/skills', input)
}

export function updateCandidateSkill(
  id: string,
  input: CandidateSkillUpdateInput,
): Promise<CandidateSkill> {
  return apiClient.patch<CandidateSkill>(`/candidates/me/skills/${id}`, input)
}

export function deleteCandidateSkill(id: string): Promise<void> {
  return apiClient.delete<void>(`/candidates/me/skills/${id}`)
}

export function getSkills(search?: string): Promise<Skill[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : ''
  return apiClient.get<Skill[]>(`/skills${query}`)
}

// Professional profile

export function getCandidateProfessionalProfile(): Promise<CandidateProfessionalProfile> {
  return apiClient.get<CandidateProfessionalProfile>(
    '/candidates/me/professional-profile',
  )
}

// Work experience

export function createWorkExperience(
  input: WorkExperienceInput,
): Promise<WorkExperience> {
  return apiClient.post<WorkExperience>(
    '/candidates/me/work-experiences',
    input,
  )
}

export function updateWorkExperience(
  id: string,
  input: Partial<WorkExperienceInput>,
): Promise<WorkExperience> {
  return apiClient.patch<WorkExperience>(
    `/candidates/me/work-experiences/${id}`,
    input,
  )
}

export function deleteWorkExperience(id: string): Promise<{ message: string }> {
  return apiClient.delete<{ message: string }>(
    `/candidates/me/work-experiences/${id}`,
  )
}

// Education

export function createEducation(input: EducationInput): Promise<Education> {
  return apiClient.post<Education>('/candidates/me/educations', input)
}

export function updateEducation(
  id: string,
  input: Partial<EducationInput>,
): Promise<Education> {
  return apiClient.patch<Education>(`/candidates/me/educations/${id}`, input)
}

export function deleteEducation(id: string): Promise<{ message: string }> {
  return apiClient.delete<{ message: string }>(
    `/candidates/me/educations/${id}`,
  )
}

// Certifications

export function createCertification(
  input: CertificationInput,
): Promise<Certification> {
  return apiClient.post<Certification>('/candidates/me/certifications', input)
}

export function updateCertification(
  id: string,
  input: Partial<CertificationInput>,
): Promise<Certification> {
  return apiClient.patch<Certification>(
    `/candidates/me/certifications/${id}`,
    input,
  )
}

export function deleteCertification(id: string): Promise<{ message: string }> {
  return apiClient.delete<{ message: string }>(
    `/candidates/me/certifications/${id}`,
  )
}

// Languages

export function createCandidateLanguage(
  input: CandidateLanguageInput,
): Promise<CandidateLanguage> {
  return apiClient.post<CandidateLanguage>('/candidates/me/languages', input)
}

export function updateCandidateLanguage(
  id: string,
  input: Partial<CandidateLanguageInput>,
): Promise<CandidateLanguage> {
  return apiClient.patch<CandidateLanguage>(
    `/candidates/me/languages/${id}`,
    input,
  )
}

export function deleteCandidateLanguage(
  id: string,
): Promise<{ message: string }> {
  return apiClient.delete<{ message: string }>(`/candidates/me/languages/${id}`)
}

// CV builder

export function getCandidateCvBuilder(): Promise<CvBuilderData> {
  return apiClient.get<CvBuilderData>('/candidates/me/cv-builder')
}

export function previewCandidateCv(
  options: CvBuilderOptions,
): Promise<CvPreview> {
  return apiClient.post<CvPreview>('/candidates/me/cv-builder/preview', options)
}

export function generateCandidateCv(options: CvBuilderOptions): Promise<Blob> {
  return apiClient.postBlob('/candidates/me/cv-builder/generate', options)
}
