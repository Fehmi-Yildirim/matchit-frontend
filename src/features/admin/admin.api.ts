import type { AdminUpdateUserRequest, User } from '@matchit/shared-core'
import { apiClient } from '../../services/api/apiClient'

export type UpdateUserRequest = AdminUpdateUserRequest

export async function getUsers(): Promise<User[]> {
  return apiClient.get<User[]>('/users')
}

export async function getUser(id: string): Promise<User> {
  return apiClient.get<User>(`/users/${id}`)
}

export async function updateUser(
  id: string,
  data: UpdateUserRequest,
): Promise<User> {
  return apiClient.patch<User>(`/users/${id}`, data)
}

export async function deactivateUser(id: string): Promise<User> {
  return apiClient.patch<User>(`/users/${id}/deactivate`, {})
}

export async function reactivateUser(id: string): Promise<User> {
  return apiClient.patch<User>(`/users/${id}/reactivate`, {})
}

export async function deleteUser(id: string): Promise<void> {
  await apiClient.delete<void>(`/users/${id}`)
}
