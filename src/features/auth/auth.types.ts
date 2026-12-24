import type { UserRole, UserStatus } from '../../types/user'

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
  firstName: string
  lastName: string
  role: Extract<UserRole, 'CANDIDATE' | 'RECRUITER'>
}

export interface AuthUser {
  id: string
  email: string
  firstName: string
  lastName: string
  role: UserRole
  status: UserStatus
  isDemo: boolean
}

export interface AuthResponse {
  accessToken: string
  user: AuthUser
}

export interface RegisterResponse {
  message: string
  user: {
    id: string
    email: string
    firstName: string
    lastName: string
    role: UserRole
    status: UserStatus
    createdAt: string
  }
}

export interface ForgotPasswordRequest {
  email: string
}

export interface ForgotPasswordResponse {
  message: string
}

export interface ResetPasswordRequest {
  token: string
  newPassword: string
}

export interface ResetPasswordResponse {
  message: string
}

export interface UpdateUserRequest {
  firstName: string
  lastName: string
}
