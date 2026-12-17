import {
    fireEvent,
    render,
    screen,
    waitFor,
} from '../../test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import CandidateSkills from '../../../src/features/candidate/CandidateSkills'
import {
    createCandidateSkill,
    deleteCandidateSkill,
    getCandidateSkills,
    getSkills,
    updateCandidateSkill,
} from '../../../src/features/candidate/candidate.api'
import { ApiError } from '../../../src/services/api/apiError'

vi.mock('../../../src/features/candidate/candidate.api', () => ({
    createCandidateSkill: vi.fn(),
    deleteCandidateSkill: vi.fn(),
    getCandidateSkills: vi.fn(),
    getSkills: vi.fn(),
    updateCandidateSkill: vi.fn(),
}))

const mockedGetCandidateSkills = vi.mocked(getCandidateSkills)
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

function renderSkills() {
    return render(<CandidateSkills />)
}

async function openAddSkillForm() {
    fireEvent.click(await screen.findByRole('button', { name: 'Add skill' }))
}

describe('CandidateSkills', () => {
    beforeEach(() => {
        vi.clearAllMocks()

        mockedGetCandidateSkills.mockResolvedValue([candidateReactSkill])
        mockedGetSkills.mockResolvedValue([reactSkill, typescriptSkill])
        mockedCreateCandidateSkill.mockResolvedValue(candidateReactSkill)
        mockedUpdateCandidateSkill.mockResolvedValue(candidateReactSkill)
        mockedDeleteCandidateSkill.mockResolvedValue(undefined)
    })

    it('loads and displays candidate skills', async () => {
        renderSkills()

        expect(screen.getByRole('status')).toHaveTextContent(
            'Loading skills...',
        )

        await waitFor(() => {
            expect(screen.getByText(/^React\s*:/)).toBeInTheDocument()
            expect(screen.getByText(/Proficiency\s*:\s*4\s*\/5/)).toBeInTheDocument()
            expect(screen.getByText(/Experience\s*:\s*3\s*years/)).toBeInTheDocument()
        })

        expect(mockedGetCandidateSkills).toHaveBeenCalledTimes(1)
        expect(mockedGetSkills).toHaveBeenCalledTimes(1)
    })

    it('shows an empty state when no skills exist', async () => {
        mockedGetCandidateSkills.mockResolvedValueOnce([])

        renderSkills()

        await waitFor(() => {
            expect(screen.getByText('No skills added yet.')).toBeInTheDocument()
        })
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

        renderSkills()
        await openAddSkillForm()

        await waitFor(() => {
            expect(
                screen.getByRole('option', { name: 'TypeScript' }),
            ).toBeInTheDocument()
        })

        fireEvent.change(screen.getByLabelText('Skill'), {
            target: { value: typescriptSkill.id },
        })

        fireEvent.change(screen.getByLabelText('Proficiency level'), {
            target: { value: '5' },
        })

        fireEvent.change(screen.getByLabelText('Years of experience'), {
            target: { value: '2' },
        })

        fireEvent.click(screen.getByRole('button', { name: 'Save' }))

        await waitFor(() => {
            expect(mockedCreateCandidateSkill).toHaveBeenCalledWith({
                skillId: typescriptSkill.id,
                proficiencyLevel: 5,
                yearsOfExperience: 2,
            })
        })

        expect(
            screen.getByText('Skill added successfully.'),
        ).toBeInTheDocument()
        expect(screen.getByText(/^TypeScript\s*:/)).toBeInTheDocument()
    })

    it('updates a skill', async () => {
        mockedUpdateCandidateSkill.mockResolvedValueOnce({
            ...candidateReactSkill,
            proficiencyLevel: 5,
            yearsOfExperience: 4,
        })

        renderSkills()

        await waitFor(() => {
            expect(screen.getByText(/^React\s*:/)).toBeInTheDocument()
        })

        fireEvent.click(screen.getByRole('button', { name: 'Edit' }))

        const proficiencyInput = screen.getByLabelText('Proficiency level')
        const experienceInput = screen.getByLabelText('Years of experience')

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

        expect(
            screen.getByText('Skill updated successfully.'),
        ).toBeInTheDocument()
    })

    it('removes a skill after confirmation', async () => {
        renderSkills()

        await waitFor(() => {
            expect(screen.getByText(/^React\s*:/)).toBeInTheDocument()
        })

        fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
        fireEvent.click(await screen.findByRole('button', { name: 'Delete' }))

        await waitFor(() => {
            expect(mockedDeleteCandidateSkill).toHaveBeenCalledWith(
                candidateReactSkill.id,
            )
        })

        expect(
            screen.queryByText(/Proficiency\s*:\s*4\s*\/5/),
        ).not.toBeInTheDocument()

        expect(
            screen.getByText('Skill removed successfully.'),
        ).toBeInTheDocument()
    })

    it('does not remove a skill when confirmation is cancelled', async () => {
        renderSkills()

        await waitFor(() => {
            expect(screen.getByText(/^React\s*:/)).toBeInTheDocument()
        })

        fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
        fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }))

        expect(mockedDeleteCandidateSkill).not.toHaveBeenCalled()
    })

    it('handles duplicate skill errors', async () => {
        mockedCreateCandidateSkill.mockRejectedValueOnce(
            new ApiError(409, 'Duplicate skill'),
        )

        renderSkills()
        await openAddSkillForm()

        await waitFor(() => {
            expect(
                screen.getByRole('option', { name: 'TypeScript' }),
            ).toBeInTheDocument()
        })

        fireEvent.change(screen.getByLabelText('Skill'), {
            target: { value: typescriptSkill.id },
        })

        fireEvent.click(screen.getByRole('button', { name: 'Save' }))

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

        renderSkills()
        await openAddSkillForm()

        await waitFor(() => {
            expect(
                screen.getByRole('option', { name: 'TypeScript' }),
            ).toBeInTheDocument()
        })

        fireEvent.change(screen.getByLabelText('Skill'), {
            target: { value: typescriptSkill.id },
        })

        fireEvent.click(screen.getByRole('button', { name: 'Save' }))

        await waitFor(() => {
            expect(screen.getByRole('alert')).toHaveTextContent(
                'The selected skill could not be found.',
            )
        })
    })

    it('handles loading errors and allows retry', async () => {
        mockedGetCandidateSkills
            .mockRejectedValueOnce(new ApiError(500, 'Server error'))
            .mockResolvedValueOnce([candidateReactSkill])

        renderSkills()

        await waitFor(() => {
            expect(screen.getByRole('alert')).toHaveTextContent(
                'Unable to load your skills.',
            )
        })

        fireEvent.click(
            screen.getByRole('button', { name: 'Try again' }),
        )

        await waitFor(() => {
            expect(mockedGetCandidateSkills).toHaveBeenCalledTimes(2)
            expect(mockedGetSkills).toHaveBeenCalledTimes(2)
        })

        expect(screen.getByText(/^React\s*:/)).toBeInTheDocument()
    })
})
