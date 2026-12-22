import type {
  User,
  UserProfile,
  UserRole,
  UserStatus,
} from '@matchit/shared-core'

export const USER_ROLES = {
  CANDIDATE: 'CANDIDATE',
  RECRUITER: 'RECRUITER',
  ADMIN: 'ADMIN',
} as const

export const USER_STATUSES = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  PENDING: 'PENDING',
  SUSPENDED: 'SUSPENDED',
  DELETED: 'DELETED',
} as const

export type { User, UserRole, UserStatus }

export interface CurrentUser extends UserProfile {
  candidate: CandidateSummary | null
  recruiter: RecruiterSummary | null
}

export interface CandidateSummary {
  id: string
  headline: string | null
  summary: string | null
  location: string | null
  salaryMin: string | null
  salaryMax: string | null
  currency: string | null
  availabilityDate: string | null
  remotePreference: string | null
  createdAt: string
  updatedAt: string
}

export interface RecruiterSummary {
  id: string
  companyId: string | null
  jobTitle: string | null
  createdAt: string
  updatedAt: string
}
