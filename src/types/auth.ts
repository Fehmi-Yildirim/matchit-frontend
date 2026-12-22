import type { UserRole } from '@matchit/shared-core'

export type {
  AuthUser,
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
} from '@matchit/shared-core'

export type DemoLoginRole = Extract<UserRole, 'CANDIDATE' | 'RECRUITER'>
