import { env } from '../../config/env'
import type { ApiErrorDetails } from '../../types/api'
import { ApiError } from './apiError'
import { authToken } from './authToken'
import { apiLoading, publicApiLoading } from './apiLoading'

type LoadingScope = 'app' | 'public' | 'none'

async function request<T>(
  endpoint: string,
  options?: RequestInit,
  responseType: 'json' | 'blob' = 'json',
  loadingScope: LoadingScope = 'app',
): Promise<T> {
  const token = authToken.get()

  const isFormData =
    typeof FormData !== 'undefined' && options?.body instanceof FormData

  if (loadingScope === 'app') {
    apiLoading.start()
  } else if (loadingScope === 'public') {
    publicApiLoading.start()
  }

  try {
    let response: Response

    try {
      response = await fetch(`${env.apiBaseUrl}${endpoint}`, {
        ...options,
        headers: {
          ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...options?.headers,
        },
      })
    } catch (error) {
      throw new ApiError(0, 'Unable to connect to the API', {
        cause: error,
      })
    }

    if (!response.ok) {
      let details: ApiErrorDetails | undefined

      try {
        details = (await response.json()) as ApiErrorDetails
      } catch {
        // Response bevat geen JSON body.
      }

      const message =
        typeof details?.message === 'string'
          ? details.message
          : Array.isArray(details?.message)
            ? details.message.join(', ')
            : `API request failed with status ${response.status}`

      throw new ApiError(response.status, message, details)
    }

    if (response.status === 204) {
      return undefined as T
    }

    return responseType === 'blob'
      ? ((await response.blob()) as T)
      : ((await response.json()) as T)
  } finally {
    if (loadingScope === 'app') {
      apiLoading.finish()
    } else if (loadingScope === 'public') {
      publicApiLoading.finish()
    }
  }
}

export const apiClient = {
  get<T>(endpoint: string) {
    return request<T>(endpoint)
  },

  getQuietly<T>(endpoint: string) {
    return request<T>(endpoint, undefined, 'json', 'none')
  },

  getBlob(endpoint: string): Promise<Blob> {
    return request<Blob>(endpoint, undefined, 'blob')
  },

  postBlob(endpoint: string, body?: unknown): Promise<Blob> {
    const isFormData =
      typeof FormData !== 'undefined' && body instanceof FormData

    return request<Blob>(
      endpoint,
      {
        method: 'POST',
        ...(body !== undefined
          ? { body: isFormData ? body : JSON.stringify(body) }
          : {}),
      },
      'blob',
    )
  },

  getPublic<T>(endpoint: string) {
    return request<T>(endpoint, undefined, 'json', 'public')
  },

  post<T>(endpoint: string, body?: unknown) {
    const isFormData =
      typeof FormData !== 'undefined' && body instanceof FormData

    return request<T>(endpoint, {
      method: 'POST',
      ...(body !== undefined
        ? { body: isFormData ? body : JSON.stringify(body) }
        : {}),
    })
  },

  postPublic<T>(endpoint: string, body?: unknown) {
    const isFormData =
      typeof FormData !== 'undefined' && body instanceof FormData

    return request<T>(
      endpoint,
      {
        method: 'POST',
        ...(body !== undefined
          ? { body: isFormData ? body : JSON.stringify(body) }
          : {}),
      },
      'json',
      'public',
    )
  },

  patch<T>(endpoint: string, body: unknown) {
    return request<T>(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
    })
  },

  put<T>(endpoint: string, body: unknown) {
    return request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    })
  },

  delete<T>(endpoint: string) {
    return request<T>(endpoint, { method: 'DELETE' })
  },
}
