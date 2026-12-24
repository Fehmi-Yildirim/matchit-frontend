import type { UserRole } from './user'

export type {
  AuthUser,
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
} from '../features/auth/auth.types'

export type DemoLoginRole = Extract<UserRole, 'CANDIDATE' | 'RECRUITER'>
