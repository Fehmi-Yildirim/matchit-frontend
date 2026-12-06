import { createContext } from 'react'
import type { AuthUser, DemoLoginRole } from '../../types/auth'
import type { CurrentUser } from '../../types/user'

export type CompanyStatus =
  | 'not-required'
  | 'loading'
  | 'available'
  | 'missing'
  | 'error'

export interface AuthContextValue {
  user: CurrentUser | null
  accessToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  companyStatus: CompanyStatus
  refreshCompanyStatus: () => Promise<void>
  login: (email: string, password: string) => Promise<AuthUser>
  logout: () => void
  updateUser: (firstName: string, lastName: string) => Promise<CurrentUser>
  demoLogin: (role: DemoLoginRole) => Promise<AuthUser>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
