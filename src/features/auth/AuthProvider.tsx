import { useEffect, useState, type ReactNode } from 'react'
import { getCurrentUser, login, demoLogin, updateCurrentUser } from './auth.api'
import {
  getAccessToken,
  setAccessToken,
  clearAccessToken,
} from './auth.storage'
import {
  AuthContext,
  type AuthContextValue,
  type CompanyStatus,
} from './auth.context'
import type { AuthUser, DemoLoginRole } from '../../types/auth'
import type { CurrentUser } from '../../types/user'
import { apiClient } from '../../services/api/apiClient'
import { ApiError } from '../../services/api/apiError'
import { publicApiLoading } from '../../services/api/apiLoading'

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [accessToken, setToken] = useState<string | null>(getAccessToken())
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [companyStatus, setCompanyStatus] =
    useState<CompanyStatus>('not-required')

  const checkCompanyStatus = async (
    currentUser: CurrentUser,
  ): Promise<void> => {
    if (currentUser.role !== 'RECRUITER' || currentUser.isDemo === true) {
      setCompanyStatus('not-required')
      return
    }

    setCompanyStatus('loading')

    try {
      await apiClient.getQuietly<unknown>('/companies/me')
      setCompanyStatus('available')
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        setCompanyStatus('missing')
      } else {
        setCompanyStatus('error')
      }
    }
  }

  const refreshCompanyStatus = async (): Promise<void> => {
    if (!user) {
      setCompanyStatus('not-required')
      return
    }

    await checkCompanyStatus(user)
  }

  useEffect(() => {
    const initializeSession = async () => {
      const token = getAccessToken()

      if (!token) {
        setIsLoading(false)
        return
      }

      try {
        const currentUser = await getCurrentUser()

        setToken(token)
        setUser(currentUser)

        await checkCompanyStatus(currentUser)
      } catch {
        clearAccessToken()
        setToken(null)
        setUser(null)
        setCompanyStatus('not-required')
      } finally {
        setIsLoading(false)
      }
    }

    void initializeSession()
  }, [])

  const handleLogin = async (
    email: string,
    password: string,
  ): Promise<AuthUser> => {
    setIsLoading(true)
    publicApiLoading.start()

    try {
      const response = await login({ email, password })

      setAccessToken(response.accessToken)
      setToken(response.accessToken)

      const currentUser = await getCurrentUser({ trackLoading: false })

      setUser(currentUser)

      await checkCompanyStatus(currentUser)

      return response.user
    } finally {
      publicApiLoading.finish()
      setIsLoading(false)
    }
  }

  const handleUpdateUser = async (
    firstName: string,
    lastName: string,
  ): Promise<CurrentUser> => {
    const updatedUser = await updateCurrentUser({ firstName, lastName })

    const nextUser: CurrentUser = {
      ...updatedUser,
      isDemo: user?.isDemo ?? false,
    }

    setUser(nextUser)

    return nextUser
  }

  const logout = () => {
    clearAccessToken()
    setToken(null)
    setUser(null)
    setCompanyStatus('not-required')
  }

  const handleDemoLogin = async (role: DemoLoginRole): Promise<AuthUser> => {
    setIsLoading(true)
    publicApiLoading.start()

    try {
      const response = await demoLogin(role)

      setAccessToken(response.accessToken)
      setToken(response.accessToken)

      const currentUser = await getCurrentUser({ trackLoading: false })

      setUser(currentUser)

      await checkCompanyStatus(currentUser)

      return response.user
    } catch (error) {
      clearAccessToken()
      setToken(null)
      setUser(null)
      setCompanyStatus('not-required')

      throw error
    } finally {
      publicApiLoading.finish()
      setIsLoading(false)
    }
  }

  const value: AuthContextValue = {
    user,
    accessToken,
    isAuthenticated: Boolean(accessToken) && user !== null,
    isLoading,
    companyStatus,
    refreshCompanyStatus,
    login: handleLogin,
    logout,
    updateUser: handleUpdateUser,
    demoLogin: handleDemoLogin,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
