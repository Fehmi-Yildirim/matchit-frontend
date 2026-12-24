import { apiClient } from '../../services/api/apiClient'
import type {
  CreateContactRequest,
  CreateContactResponse,
} from './contact.types'

export function submitContactRequest(
  data: CreateContactRequest,
): Promise<CreateContactResponse> {
  return apiClient.postPublic<CreateContactResponse>('/contact', data)
}
