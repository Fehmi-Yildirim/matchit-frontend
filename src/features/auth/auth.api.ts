import type {
  AuthResponse,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
  UpdateUserRequest,
} from '@matchit/shared-core'
import { apiClient } from '../../services/api/apiClient'
import type { DemoLoginRole } from '../../types/auth'
import type { CurrentUser } from '../../types/user'

export function register(data: RegisterRequest): Promise<RegisterResponse> {
  return apiClient.postPublic<RegisterResponse>('/auth/register', data)
}

export function login(data: LoginRequest): Promise<AuthResponse> {
  return apiClient.postPublic<AuthResponse>('/auth/login', data)
}

export function getCurrentUser(options?: {
  trackLoading?: boolean
}): Promise<CurrentUser> {
  if (options?.trackLoading === false) {
    return apiClient.getQuietly<CurrentUser>('/users/me')
  }

  return apiClient.get<CurrentUser>('/users/me')
}

export function updateCurrentUser(
  data: UpdateUserRequest,
): Promise<CurrentUser> {
  return apiClient.patch<CurrentUser>('/users/me', data)
}

export function demoLogin(role: DemoLoginRole): Promise<AuthResponse> {
  return apiClient.postPublic<AuthResponse>('/auth/demo-login', { role })
}

export function forgotPassword(
  data: ForgotPasswordRequest,
): Promise<ForgotPasswordResponse> {
  return apiClient.postPublic<ForgotPasswordResponse>(
    '/auth/forgot-password',
    data,
  )
}

export function resetPassword(
  data: ResetPasswordRequest,
): Promise<ResetPasswordResponse> {
  return apiClient.postPublic<ResetPasswordResponse>(
    '/auth/reset-password',
    data,
  )
}
