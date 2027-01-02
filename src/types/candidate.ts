import { LANGUAGE_PROFICIENCIES } from '../constants/candidate'

export interface CandidateProfile {
  id: string
  userId: string
  headline: string | null
  summary: string | null
  location: string | null
  salaryMin: string | null
  salaryMax: string | null
  currency: string | null
  availabilityDate: string | null
  remotePreference: string | null
  photoUrl: string | null
  cvOriginalName: string | null
  cvMimeType: string | null
  cvSize: number | null
  cvExpiresAt: string | null
  cvRetentionConsent: boolean
  cvConsentAt: string | null
  cvUrl: string | null
  createdAt: string
  updatedAt: string
  phoneNumber: string | null
  dateOfBirth: string | null
  address: string | null
  postalCode: string | null
  city: string | null
  country: string | null
  gender: CandidateGender | null
  employmentSituation: EmploymentSituation | null
  minimumHoursPerWeek: number | null
  maximumHoursPerWeek: number | null
  workingHoursType: WorkingHoursType | null
  availableForWork: boolean
  drivingLicenseCategories: string[]
}

export interface CandidateProfileInput extends CandidatePersonalInformationInput {
  headline?: string
  summary?: string
  location?: string
  salaryMin?: number
  salaryMax?: number
  currency?: string
  availabilityDate?: string | null
  remotePreference?: string
  employmentSituation?: EmploymentSituation | null
  minimumHoursPerWeek?: number | null
  maximumHoursPerWeek?: number | null
  workingHoursType?: WorkingHoursType | null
  availableForWork?: boolean
  drivingLicenseCategories?: string[]
}

export interface CandidateSkill {
  id: string
  skillId: string
  proficiencyLevel: number
  yearsOfExperience: number
  source: string
  skill: {
    id: string
    name: string
    slug: string
    category: string
    description: string | null
  }
}

export interface CandidateSkillInput {
  skillId: string
  proficiencyLevel: number
  yearsOfExperience: number
}

export interface CandidateSkillUpdateInput {
  proficiencyLevel?: number
  yearsOfExperience?: number
}

export interface Skill {
  id: string
  name: string
  slug: string
  category: string
  description: string | null
  createdAt: string
  updatedAt: string
}

export type EmploymentType =
  'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'FREELANCE' | 'INTERNSHIP'

export type LanguageProficiency = (typeof LANGUAGE_PROFICIENCIES)[number]

export interface WorkExperienceTranslation {
  id?: string
  locale: 'nl' | 'en'
  jobTitle: string
  companyName: string
  description: string | null
}

export interface WorkExperienceTranslationInput {
  locale: 'nl' | 'en'
  jobTitle: string
  companyName: string
  description?: string | null
}

export interface WorkExperience {
  id: string
  translations: WorkExperienceTranslation[]
  employmentType: EmploymentType | null
  startDate: string
  endDate: string | null
  isCurrent: boolean
  createdAt: string
  updatedAt: string
}

export interface WorkExperienceInput {
  translations: WorkExperienceTranslationInput[]
  employmentType?: EmploymentType
  startDate: string
  endDate?: string | null
  isCurrent?: boolean
}

export interface Education {
  id: string
  institutionName: string
  degree: string | null
  fieldOfStudy: string | null
  startDate: string | null
  endDate: string | null
  description: string | null
  createdAt: string
  updatedAt: string
}

export interface EducationInput {
  institutionName: string
  degree?: string
  fieldOfStudy?: string
  startDate?: string
  endDate?: string
  description?: string
}

export interface Certification {
  id: string
  name: string
  issuingOrganization: string
  issueDate: string | null
  expirationDate: string | null
  credentialId: string | null
  credentialUrl: string | null
  createdAt: string
  updatedAt: string
}

export interface CertificationInput {
  name: string
  issuingOrganization: string
  issueDate?: string
  expirationDate?: string
  credentialId?: string
  credentialUrl?: string
}

export interface CandidateLanguage {
  id: string
  language: string
  proficiency: LanguageProficiency
  createdAt: string
  updatedAt: string
}

export interface CandidateLanguageInput {
  language: string
  proficiency: LanguageProficiency
}

export interface CandidateProfessionalProfile {
  workExperiences: WorkExperience[]
  educations: Education[]
  certifications: Certification[]
  languages: CandidateLanguage[]
}

export type CandidateGender = 'MALE' | 'FEMALE' | 'PREFER_NOT_TO_SAY'

export interface CandidatePersonalInformationInput {
  phoneNumber?: string | null
  dateOfBirth?: string | null
  address?: string | null
  postalCode?: string | null
  city?: string | null
  country?: string | null
  gender?: CandidateGender | null
}

export type EmploymentSituation =
  'EMPLOYED' | 'JOB_SEEKER' | 'STUDENT' | 'SELF_EMPLOYED' | 'OTHER'

export type WorkingHoursType = 'OFFICE_HOURS' | 'VARIABLE_SHIFTS'
