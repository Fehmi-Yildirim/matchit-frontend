import { fireEvent, render, screen, waitFor, within } from '../test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'

import ProfilePage from '../../src/pages/ProfilePage'
import { useAuth } from '../../src/features/auth/useAuth'
import {
  createCandidateProfile,
  getCandidateProfile,
  updateCandidateProfile,
} from '../../src/features/candidate/candidate.api'
import {
  getRecruiterProfile,
  updateRecruiterProfile,
} from '../../src/features/recruiter/recruiter.api'
import { ApiError } from '../../src/services/api/apiError'

vi.mock('../../src/features/auth/useAuth', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../../src/features/candidate/candidate.api', () => ({
  createCandidateProfile: vi.fn(),
  getCandidateProfile: vi.fn(),
  getCandidateProfessionalProfile: vi.fn().mockResolvedValue({
    workExperiences: [],
    educations: [],
    certifications: [],
    languages: [],
    profileTranslations: [],
  }),
  updateCandidateProfile: vi.fn(),
}))

vi.mock('../../src/features/candidate/CandidateSkills', () => ({
  default: () => <div>Candidate skills</div>,
}))

vi.mock('../../src/features/recruiter/recruiter.api', () => ({
  getRecruiterProfile: vi.fn(),
  updateRecruiterProfile: vi.fn(),
}))

vi.mock('../../src/features/candidate/candidate.api', () => ({
  createCandidateProfile: vi.fn(),
  getCandidateProfile: vi.fn(),
  getCandidateProfessionalProfile: vi.fn().mockResolvedValue({
    workExperiences: [],
    educations: [],
    certifications: [],
    languages: [],
    profileTranslations: [],
  }),
  updateCandidateProfile: vi.fn(),
  getCandidatePhoto: vi.fn().mockResolvedValue(new Blob()),
  uploadCandidatePhoto: vi.fn(),
  deleteCandidatePhoto: vi.fn(),
}))

const candidateUser = {
  id: 'user-1',
  email: 'candidate@example.com',
  firstName: 'Test',
  lastName: 'User',
  role: 'CANDIDATE' as const,
  status: 'ACTIVE' as const,
  isDemo: false,
  candidate: null,
  recruiter: null,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
}

const candidateProfile = {
  id: 'profile-1',
  userId: 'user-1',
  headline: 'Frontend Developer',
  summary: 'Experienced developer',
  location: 'Amsterdam',
  salaryMin: '50000',
  salaryMax: '70000',
  currency: 'EUR',
  availabilityDate: '2026-02-01',
  remotePreference: 'HYBRID',
  phoneNumber: '+31612345678',
  dateOfBirth: null,
  address: 'Example Street 1',
  postalCode: '1012AB',
  city: 'Amsterdam',
  country: 'Netherlands',
  gender: null,
  employmentSituation: null,
  minimumHoursPerWeek: null,
  maximumHoursPerWeek: null,
  workingHoursType: null,
  availableForWork: false,
  drivingLicenseCategories: [],
  photoUrl: null,
  cvOriginalName: null,
  cvMimeType: null,
  cvSize: null,
  cvExpiresAt: null,
  cvRetentionConsent: false,
  cvConsentAt: null,
  cvUrl: null,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
}

const recruiterUser = {
  id: 'user-2',
  email: 'recruiter@example.com',
  firstName: 'Robert',
  lastName: 'Cook',
  role: 'RECRUITER' as const,
  status: 'ACTIVE' as const,
  isDemo: false,
  candidate: null,
  recruiter: null,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
}

const recruiterProfile = {
  id: 'recruiter-profile-1',
  userId: 'user-2',
  companyId: 'company-1',
  jobTitle: 'Technical Recruiter',
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
}

const mockedUseAuth = vi.mocked(useAuth)
const mockedGetCandidateProfile = vi.mocked(getCandidateProfile)
const mockedCreateCandidateProfile = vi.mocked(createCandidateProfile)
const mockedUpdateCandidateProfile = vi.mocked(updateCandidateProfile)
const mockedGetRecruiterProfile = vi.mocked(getRecruiterProfile)
const mockedUpdateRecruiterProfile = vi.mocked(updateRecruiterProfile)

function renderProfilePage(tab: 'account' | 'candidate' = 'account') {
  return render(
    <MemoryRouter initialEntries={[`/profile?tab=${tab}`]}>
      <ProfilePage />
    </MemoryRouter>,
  )
}

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    mockedUseAuth.mockReturnValue({
      user: candidateUser,
      accessToken: 'test-access-token',
      isAuthenticated: true,
      isLoading: false,
      companyStatus: 'not-required',
      refreshCompanyStatus: vi.fn().mockResolvedValue(undefined),
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
      demoLogin: vi.fn(),
    })

    mockedGetCandidateProfile.mockResolvedValue(candidateProfile)
    mockedCreateCandidateProfile.mockResolvedValue(candidateProfile)
    mockedUpdateCandidateProfile.mockResolvedValue(candidateProfile)

    mockedGetRecruiterProfile.mockResolvedValue(recruiterProfile)
    mockedUpdateRecruiterProfile.mockResolvedValue(recruiterProfile)
  })

  it('shows loading state', () => {
    mockedGetCandidateProfile.mockReturnValue(new Promise(() => undefined))

    renderProfilePage('candidate')

    expect(screen.getByRole('status')).toHaveTextContent(
      'Loading candidate profile...',
    )
  })

  it('loads and displays candidate personal information', async () => {
    renderProfilePage('candidate')

    const personalSection = await screen.findByRole('region', {
      name: 'Personal information',
    })

    fireEvent.click(
      within(personalSection).getByRole('button', { name: 'Edit profile' }),
    )

    expect(await screen.findByLabelText('Phone number')).toHaveValue(
      '+31612345678',
    )
    expect(screen.getByLabelText('Address')).toHaveValue('Example Street 1')
  })

  it('shows an error when loading the profile fails', async () => {
    mockedGetCandidateProfile.mockRejectedValue(new Error('Request failed'))

    renderProfilePage('candidate')

    expect(
      await screen.findByRole('heading', {
        name: 'Profile unavailable',
      }),
    ).toBeInTheDocument()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Unable to load your candidate profile.',
    )

    expect(
      screen.getByRole('button', {
        name: 'Try again',
      }),
    ).toBeInTheDocument()
  })

  it('retries loading the candidate profile', async () => {
    mockedGetCandidateProfile
      .mockRejectedValueOnce(new Error('Request failed'))
      .mockResolvedValueOnce(candidateProfile)

    renderProfilePage('candidate')

    expect(
      await screen.findByRole('heading', {
        name: 'Profile unavailable',
      }),
    ).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Try again',
      }),
    )

    await waitFor(() => {
      expect(mockedGetCandidateProfile).toHaveBeenCalledTimes(2)
    })

    const personalSection = await screen.findByRole('region', {
      name: 'Personal information',
    })
    fireEvent.click(
      within(personalSection).getByRole('button', { name: 'Edit profile' }),
    )
    expect(await screen.findByLabelText('Phone number')).toHaveValue(
      '+31612345678',
    )
  })

  it('handles a missing candidate profile as an empty state', async () => {
    mockedGetCandidateProfile.mockRejectedValueOnce(
      new ApiError(404, 'Profile not found'),
    )

    renderProfilePage('candidate')

    const personalSection = await screen.findByRole('region', {
      name: 'Personal information',
    })

    fireEvent.click(
      within(personalSection).getByRole('button', { name: 'Edit profile' }),
    )

    expect(await screen.findByLabelText('Phone number')).toBeInTheDocument()

    expect(within(personalSection).queryByRole('alert')).not.toBeInTheDocument()

    expect(
      within(personalSection).getByRole('button', { name: 'Save profile' }),
    ).toBeInTheDocument()
  })

  it('creates a candidate profile', async () => {
    mockedGetCandidateProfile.mockRejectedValueOnce(
      new ApiError(404, 'Profile not found'),
    )

    const createdProfile = {
      ...candidateProfile,
      headline: 'New Frontend Developer',
    }

    mockedCreateCandidateProfile.mockResolvedValue(createdProfile)
    mockedGetCandidateProfile.mockResolvedValueOnce(createdProfile)

    renderProfilePage('candidate')

    const personalSection = await screen.findByRole('region', {
      name: 'Personal information',
    })
    fireEvent.click(
      within(personalSection).getByRole('button', { name: 'Edit profile' }),
    )

    const phoneNumber = await screen.findByLabelText('Phone number')

    fireEvent.change(phoneNumber, {
      target: {
        value: '+31612345678',
      },
    })

    fireEvent.click(
      within(personalSection).getByRole('button', { name: 'Save profile' }),
    )

    await waitFor(() => {
      expect(mockedCreateCandidateProfile).toHaveBeenCalledWith({
        phoneNumber: '+31612345678',
        dateOfBirth: null,
        address: null,
        postalCode: null,
        city: null,
        country: null,
        gender: null,
        currency: 'EUR',
      })
    })

    expect(
      await screen.findByText('Profile updated successfully.'),
    ).toBeInTheDocument()
  })

  it('updates the candidate profile', async () => {
    renderProfilePage('candidate')

    const candidateSection = await screen.findByRole('region', {
      name: 'Personal information',
    })

    fireEvent.click(
      within(candidateSection).getByRole('button', {
        name: 'Edit profile',
      }),
    )

    const phoneNumber = screen.getByLabelText('Phone number')

    fireEvent.change(phoneNumber, {
      target: {
        value: '+31612345678',
      },
    })

    fireEvent.click(
      within(candidateSection).getByRole('button', {
        name: 'Save profile',
      }),
    )

    await waitFor(() => {
      expect(mockedUpdateCandidateProfile).toHaveBeenCalledWith({
        phoneNumber: '+31612345678',
        dateOfBirth: null,
        address: 'Example Street 1',
        postalCode: '1012AB',
        city: 'Amsterdam',
        country: 'Netherlands',
        gender: null,
      })
    })

    expect(
      await screen.findByText('Profile updated successfully.'),
    ).toBeInTheDocument()
  })

  it('shows an error when creating the profile fails', async () => {
    mockedGetCandidateProfile.mockRejectedValue(
      new ApiError(404, 'Profile not found'),
    )

    mockedCreateCandidateProfile.mockRejectedValue(new Error('Request failed'))

    renderProfilePage('candidate')

    const personalSection = await screen.findByRole('region', {
      name: 'Personal information',
    })
    fireEvent.click(
      within(personalSection).getByRole('button', { name: 'Edit profile' }),
    )

    await screen.findByLabelText('Phone number')

    fireEvent.click(
      within(personalSection).getByRole('button', { name: 'Save profile' }),
    )

    expect(
      await screen.findByText('Unable to update your account information.'),
    ).toBeInTheDocument()
  })

  it('shows an error when updating the profile fails', async () => {
    mockedUpdateCandidateProfile.mockRejectedValue(new Error('Request failed'))

    renderProfilePage('candidate')

    const candidateSection = await screen.findByRole('region', {
      name: 'Personal information',
    })

    fireEvent.click(
      within(candidateSection).getByRole('button', {
        name: 'Edit profile',
      }),
    )

    fireEvent.change(screen.getByLabelText('Phone number'), {
      target: {
        value: '+31698765432',
      },
    })

    fireEvent.click(
      within(candidateSection).getByRole('button', {
        name: 'Save profile',
      }),
    )

    expect(
      await screen.findByText('Unable to update your account information.'),
    ).toBeInTheDocument()
  })

  it('loads and displays the recruiter profile', async () => {
    mockedUseAuth.mockReturnValue({
      user: recruiterUser,
      accessToken: 'test-access-token',
      isAuthenticated: true,
      isLoading: false,
      companyStatus: 'not-required',
      refreshCompanyStatus: vi.fn().mockResolvedValue(undefined),
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
      demoLogin: vi.fn(),
    })

    renderProfilePage()

    expect(await screen.findByText('Technical Recruiter')).toBeInTheDocument()
    expect(mockedGetRecruiterProfile).toHaveBeenCalledTimes(1)
  })

  it('does not load the candidate profile for recruiters', async () => {
    mockedUseAuth.mockReturnValue({
      user: recruiterUser,
      accessToken: 'test-access-token',
      isAuthenticated: true,
      isLoading: false,
      companyStatus: 'not-required',
      refreshCompanyStatus: vi.fn().mockResolvedValue(undefined),
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
      demoLogin: vi.fn(),
    })

    renderProfilePage()

    expect(await screen.findByText('Technical Recruiter')).toBeInTheDocument()
    expect(mockedGetCandidateProfile).not.toHaveBeenCalled()
  })

  it('updates the recruiter profile', async () => {
    const updateUser = vi.fn().mockResolvedValue(undefined)

    mockedUseAuth.mockReturnValue({
      user: recruiterUser,
      accessToken: 'test-access-token',
      isAuthenticated: true,
      isLoading: false,
      companyStatus: 'not-required',
      refreshCompanyStatus: vi.fn().mockResolvedValue(undefined),
      login: vi.fn(),
      logout: vi.fn(),
      updateUser,
      demoLogin: vi.fn(),
    })

    renderProfilePage()

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Edit profile',
      }),
    )

    const jobTitle = screen.getByDisplayValue('Technical Recruiter')

    fireEvent.change(jobTitle, {
      target: {
        value: 'Senior Technical Recruiter',
      },
    })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save profile',
      }),
    )

    await waitFor(() => {
      expect(updateUser).toHaveBeenCalledWith('Robert', 'Cook')
    })

    expect(mockedUpdateRecruiterProfile).toHaveBeenCalledWith({
      jobTitle: 'Senior Technical Recruiter',
    })
  })

  it('shows a success message after updating the recruiter profile', async () => {
    const updateUser = vi.fn().mockResolvedValue(undefined)

    mockedUseAuth.mockReturnValue({
      user: recruiterUser,
      accessToken: 'test-access-token',
      isAuthenticated: true,
      isLoading: false,
      companyStatus: 'not-required',
      refreshCompanyStatus: vi.fn().mockResolvedValue(undefined),
      login: vi.fn(),
      logout: vi.fn(),
      updateUser,
      demoLogin: vi.fn(),
    })

    renderProfilePage()

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Edit profile',
      }),
    )

    fireEvent.change(screen.getByDisplayValue('Technical Recruiter'), {
      target: {
        value: 'Senior Technical Recruiter',
      },
    })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save profile',
      }),
    )

    expect(
      await screen.findByText('Profile updated successfully.'),
    ).toBeInTheDocument()
  })

  it('shows an error when loading the recruiter profile fails', async () => {
    mockedUseAuth.mockReturnValue({
      user: recruiterUser,
      accessToken: 'test-access-token',
      isAuthenticated: true,
      isLoading: false,
      companyStatus: 'not-required',
      refreshCompanyStatus: vi.fn().mockResolvedValue(undefined),
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
      demoLogin: vi.fn(),
    })

    mockedGetRecruiterProfile.mockRejectedValue(new Error('Request failed'))

    renderProfilePage()

    expect(
      await screen.findByRole('heading', {
        name: 'Recruiter profile unavailable',
      }),
    ).toBeInTheDocument()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Unable to load recruiter profile.',
    )

    expect(
      screen.getByRole('button', {
        name: 'Try again',
      }),
    ).toBeInTheDocument()
  })

  it('retries loading the recruiter profile', async () => {
    mockedUseAuth.mockReturnValue({
      user: recruiterUser,
      accessToken: 'test-access-token',
      isAuthenticated: true,
      isLoading: false,
      companyStatus: 'not-required',
      refreshCompanyStatus: vi.fn().mockResolvedValue(undefined),
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
      demoLogin: vi.fn(),
    })

    mockedGetRecruiterProfile
      .mockRejectedValueOnce(new Error('Request failed'))
      .mockResolvedValueOnce(recruiterProfile)

    renderProfilePage()

    expect(
      await screen.findByRole('heading', {
        name: 'Recruiter profile unavailable',
      }),
    ).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Try again',
      }),
    )

    await waitFor(() => {
      expect(mockedGetRecruiterProfile).toHaveBeenCalledTimes(2)
    })

    expect(await screen.findByText('Technical Recruiter')).toBeInTheDocument()
  })
})
