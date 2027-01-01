import { fireEvent, render, screen, waitFor, within } from '../../test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ProfessionalProfileSection from '../../../src/features/candidate/profile/ProfessionalProfileSection'
import {
  createCandidateSkill,
  deleteCandidateSkill,
  getCandidateProfessionalProfile,
  getCandidateSkills,
  getSkills,
  updateCandidateSkill,
} from '../../../src/features/candidate/candidate.api'
import { ApiError } from '../../../src/services/api/apiError'

vi.mock('../../../src/features/candidate/candidate.api', () => ({
  createCandidateSkill: vi.fn(),
  deleteCandidateSkill: vi.fn(),
  getCandidateProfessionalProfile: vi.fn(),
  getCandidateSkills: vi.fn(),
  getSkills: vi.fn(),
  updateCandidateSkill: vi.fn(),
}))

vi.mock('../../../src/features/auth/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'candidate-1', role: 'CANDIDATE', isDemo: false },
  }),
}))

const mockedGetCandidateSkills = vi.mocked(getCandidateSkills)
const mockedGetCandidateProfessionalProfile = vi.mocked(
  getCandidateProfessionalProfile,
)
const mockedGetSkills = vi.mocked(getSkills)
const mockedCreateCandidateSkill = vi.mocked(createCandidateSkill)
const mockedUpdateCandidateSkill = vi.mocked(updateCandidateSkill)
const mockedDeleteCandidateSkill = vi.mocked(deleteCandidateSkill)

const reactSkill = {
  id: 'skill-react',
  name: 'React',
  slug: 'react',
  category: 'FRONTEND',
  description: 'React development',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const typescriptSkill = {
  id: 'skill-typescript',
  name: 'TypeScript',
  slug: 'typescript',
  category: 'LANGUAGE',
  description: 'TypeScript development',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const candidateReactSkill = {
  id: 'candidate-skill-react',
  skillId: reactSkill.id,
  proficiencyLevel: 4,
  yearsOfExperience: 3,
  source: 'SELF_REPORTED',
  skill: {
    id: reactSkill.id,
    name: reactSkill.name,
    slug: reactSkill.slug,
    category: reactSkill.category,
    description: reactSkill.description,
  },
}

async function renderSkills() {
  render(<ProfessionalProfileSection />)

  await screen.findByRole('button', { name: 'Professional profile' })
  fireEvent.click(screen.getByRole('button', { name: 'Professional profile' }))
  fireEvent.click(await screen.findByRole('tab', { name: /skills/i }))
}

async function waitForSkillsToLoad() {
  await screen.findByRole('row', { name: /React/ })
}

async function selectAddSkillValues() {
  await screen.findByRole('option', { name: 'TypeScript' })

  fireEvent.change(screen.getByLabelText('Skill'), {
    target: { value: typescriptSkill.id },
  })

  fireEvent.change(screen.getByLabelText('Proficiency level'), {
    target: { value: '5' },
  })

  fireEvent.change(screen.getByLabelText('Years of experience'), {
    target: { value: '2' },
  })
}

async function openSkillActions() {
  await waitForSkillsToLoad()

  fireEvent.click(screen.getByRole('button', { name: 'Actions React' }))
}

describe('CandidateSkills', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    mockedGetCandidateProfessionalProfile.mockResolvedValue({
      workExperiences: [],
      educations: [],
      certifications: [],
      languages: [],
    })
    mockedGetCandidateSkills.mockResolvedValue([candidateReactSkill])
    mockedGetSkills.mockResolvedValue([reactSkill, typescriptSkill])
    mockedCreateCandidateSkill.mockResolvedValue(candidateReactSkill)
    mockedUpdateCandidateSkill.mockResolvedValue(candidateReactSkill)
    mockedDeleteCandidateSkill.mockResolvedValue(undefined)
  })

  it('loads and displays candidate skills', async () => {
    await renderSkills()

    await waitFor(() => {
      const reactRow = screen.getByRole('row', { name: /React/ })
      expect(reactRow).toBeInTheDocument()
      expect(within(reactRow).getByText('4/5')).toBeInTheDocument()
      expect(within(reactRow).getByText(/3\s*years/)).toBeInTheDocument()
    })

    expect(mockedGetCandidateSkills).toHaveBeenCalledTimes(1)
    expect(mockedGetSkills).toHaveBeenCalledTimes(1)
  })

  it('shows an empty state when no skills exist', async () => {
    mockedGetCandidateSkills.mockResolvedValueOnce([])

    await renderSkills()

    await waitFor(() => {
      expect(screen.getByText('No skills added yet.')).toBeInTheDocument()
    })
  })

  it('shows the add skill selectors without opening a form', async () => {
    await renderSkills()

    await screen.findByLabelText('Skill')
    expect(screen.getByLabelText('Skill')).toBeInTheDocument()
    expect(screen.getByLabelText('Proficiency level')).toBeInTheDocument()
    expect(screen.getByLabelText('Years of experience')).toBeInTheDocument()

    expect(
      screen.getByRole('option', { name: 'Select a skill' }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('option', {
        name: 'Select a proficiency level',
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('option', {
        name: 'Select years of experience',
      }),
    ).toBeInTheDocument()
  })

  it('adds a skill', async () => {
    const createdSkill = {
      ...candidateReactSkill,
      id: 'candidate-skill-typescript',
      skillId: typescriptSkill.id,
      skill: {
        id: typescriptSkill.id,
        name: typescriptSkill.name,
        slug: typescriptSkill.slug,
        category: typescriptSkill.category,
        description: typescriptSkill.description,
      },
      proficiencyLevel: 5,
      yearsOfExperience: 2,
    }

    mockedCreateCandidateSkill.mockResolvedValueOnce(createdSkill)

    await renderSkills()

    await selectAddSkillValues()

    const addButton = screen.getByRole('button', {
      name: 'Add skill',
    })

    expect(addButton).toBeEnabled()

    fireEvent.click(addButton)

    await waitFor(() => {
      expect(mockedCreateCandidateSkill).toHaveBeenCalledWith({
        skillId: typescriptSkill.id,
        proficiencyLevel: 5,
        yearsOfExperience: 2,
      })
    })

    expect(screen.getByText('Skill added successfully.')).toBeInTheDocument()

    expect(screen.getByText('TypeScript')).toBeInTheDocument()
  })

  it('updates a skill', async () => {
    mockedUpdateCandidateSkill.mockResolvedValueOnce({
      ...candidateReactSkill,
      proficiencyLevel: 5,
      yearsOfExperience: 4,
    })

    await renderSkills()

    await openSkillActions()

    fireEvent.click(screen.getByRole('menuitem', { name: 'Edit' }))

    const skillRow = screen.getByRole('row', { name: /React/ })
    const proficiencyInput = within(skillRow).getByLabelText(
      'Proficiency level',
    )
    const experienceInput = within(skillRow).getByLabelText(
      'Years of experience',
    )

    fireEvent.change(proficiencyInput, {
      target: { value: '5' },
    })

    fireEvent.change(experienceInput, {
      target: { value: '4' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(mockedUpdateCandidateSkill).toHaveBeenCalledWith(
        candidateReactSkill.id,
        {
          proficiencyLevel: 5,
          yearsOfExperience: 4,
        },
      )
    })

    expect(screen.getByText('Skill updated successfully.')).toBeInTheDocument()
  })

  it('removes a skill after confirmation', async () => {
    await renderSkills()

    await openSkillActions()

    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }))

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }))

    await waitFor(() => {
      expect(mockedDeleteCandidateSkill).toHaveBeenCalledWith(
        candidateReactSkill.id,
      )
    })

    expect(screen.queryByRole('row', { name: /React/ })).not.toBeInTheDocument()

    expect(screen.getByText('Skill removed successfully.')).toBeInTheDocument()
  })

  it('does not remove a skill when confirmation is cancelled', async () => {
    await renderSkills()

    await openSkillActions()

    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }))

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }))

    expect(mockedDeleteCandidateSkill).not.toHaveBeenCalled()
    expect(screen.getByRole('row', { name: /React/ })).toBeInTheDocument()
  })

  it('handles duplicate skill errors', async () => {
    mockedCreateCandidateSkill.mockRejectedValueOnce(
      new ApiError(409, 'Duplicate skill'),
    )

    await renderSkills()

    await selectAddSkillValues()

    fireEvent.click(screen.getByRole('button', { name: 'Add skill' }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'You already added this skill.',
      )
    })
  })

  it('handles invalid skill errors', async () => {
    mockedCreateCandidateSkill.mockRejectedValueOnce(
      new ApiError(404, 'Skill not found'),
    )

    await renderSkills()

    await selectAddSkillValues()

    fireEvent.click(screen.getByRole('button', { name: 'Add skill' }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'The selected skill could not be found.',
      )
    })
  })

  it('shows an error when skills fail to load', async () => {
    mockedGetCandidateSkills
      .mockRejectedValueOnce(new ApiError(500, 'Server error'))
      .mockResolvedValueOnce([candidateReactSkill])

    render(<ProfessionalProfileSection />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unable to load your skills.',
    )
  })
})
