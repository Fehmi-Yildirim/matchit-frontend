import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CandidateProfessionalProfile from '../../../src/features/candidate/profile/ProfessionalProfileSection'

const {
  getCandidateProfessionalProfile,
  getCandidateSkills,
  getSkills,
  createWorkExperience,
  updateWorkExperience,
  deleteWorkExperience,
  createEducation,
  updateEducation,
  deleteEducation,
  createCertification,
  updateCertification,
  deleteCertification,
  createCandidateLanguage,
  updateCandidateLanguage,
  deleteCandidateLanguage,
  translate,
} = vi.hoisted(() => ({
  getCandidateProfessionalProfile: vi.fn(),
  getCandidateSkills: vi.fn(),
  getSkills: vi.fn(),
  createWorkExperience: vi.fn(),
  updateWorkExperience: vi.fn(),
  deleteWorkExperience: vi.fn(),
  createEducation: vi.fn(),
  updateEducation: vi.fn(),
  deleteEducation: vi.fn(),
  createCertification: vi.fn(),
  updateCertification: vi.fn(),
  deleteCertification: vi.fn(),
  createCandidateLanguage: vi.fn(),
  updateCandidateLanguage: vi.fn(),
  deleteCandidateLanguage: vi.fn(),
  translate: (key: string) => key,
}))

vi.mock('../../../src/features/candidate/candidate.api', () => ({
  getCandidateProfessionalProfile,
  getCandidateSkills,
  getSkills,
  createWorkExperience,
  updateWorkExperience,
  deleteWorkExperience,
  createEducation,
  updateEducation,
  deleteEducation,
  createCertification,
  updateCertification,
  deleteCertification,
  createCandidateLanguage,
  updateCandidateLanguage,
  deleteCandidateLanguage,
}))

vi.mock('../../../src/features/auth/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'candidate-1', role: 'CANDIDATE', isDemo: false },
  }),
}))

vi.mock('../../../src/i18n/useTranslation', () => ({
  useTranslation: () => ({
    language: 'en',
    setLanguage: vi.fn(),
    t: translate,
  }),
}))

const emptyProfile = {
  workExperiences: [],
  educations: [],
  certifications: [],
  languages: [],
}

const profileWithData = {
  workExperiences: [
    {
      id: 'work-1',
      translations: [
        {
          locale: 'en',
          jobTitle: 'Software Developer',
          companyName: 'Acme',
          description: 'Building web applications',
        },
      ],
      employmentType: 'FULL_TIME',
      startDate: '2022-01-01T00:00:00.000Z',
      endDate: null,
      isCurrent: true,
    },
  ],
  educations: [
    {
      id: 'education-1',
      institutionName: 'University of Amsterdam',
      degree: 'Bachelor',
      fieldOfStudy: 'Computer Science',
      startDate: '2018-09-01T00:00:00.000Z',
      endDate: '2021-06-30T00:00:00.000Z',
      description: null,
    },
  ],
  certifications: [
    {
      id: 'certification-1',
      name: 'AWS Certified Developer',
      issuingOrganization: 'Amazon Web Services',
      issueDate: '2023-03-01T00:00:00.000Z',
      expirationDate: null,
      credentialId: 'AWS-123',
      credentialUrl: 'https://example.com/certificate',
    },
  ],
  languages: [
    {
      id: 'language-1',
      language: 'English',
      proficiency: 'FLUENT',
    },
  ],
}

const crudCases = [
  {
    section: 'workExperiences',
    item: profileWithData.workExperiences[0],
    create: createWorkExperience,
    update: updateWorkExperience,
    remove: deleteWorkExperience,
    requiredFields: {
      translations: [
        {
          locale: 'en',
          jobTitle: 'Software Developer',
          companyName: 'Acme',
          description: null,
        },
      ],
      startDate: '2022-01-01',
    },
    updateField: 'jobTitle',
    updatedValue: 'Senior Software Developer',
  },
  {
    section: 'educations',
    item: profileWithData.educations[0],
    create: createEducation,
    update: updateEducation,
    remove: deleteEducation,
    requiredFields: {
      institutionName: 'University of Amsterdam',
    },
    updateField: 'institutionName',
    updatedValue: 'TU Delft',
  },
  {
    section: 'certifications',
    item: profileWithData.certifications[0],
    create: createCertification,
    update: updateCertification,
    remove: deleteCertification,
    requiredFields: {
      name: 'AWS Certified Developer',
      issuingOrganization: 'Amazon Web Services',
    },
    updateField: 'name',
    updatedValue: 'AWS Solutions Architect',
  },
]

function profileFor(
  section: keyof typeof emptyProfile,
  item: Record<string, unknown>,
) {
  return {
    ...emptyProfile,
    [section]: [item],
  }
}

async function selectSection(
  user: ReturnType<typeof userEvent.setup>,
  section: string,
) {
  const toggle = await screen.findByRole('button', {
    name: 'professionalProfile.title',
  })

  if (toggle.getAttribute('aria-expanded') === 'false') {
    await user.click(toggle)
  }

  const tab = await screen.findByRole('tab', {
    name: new RegExp(`professionalProfile\\.${section}`),
  })

  await user.click(tab)
}

describe('CandidateProfessionalProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    getCandidateProfessionalProfile.mockResolvedValue(emptyProfile)
    getCandidateSkills.mockResolvedValue([])
    getSkills.mockResolvedValue([])

    createWorkExperience.mockResolvedValue({})
    updateWorkExperience.mockResolvedValue({})
    deleteWorkExperience.mockResolvedValue({})

    createEducation.mockResolvedValue({})
    updateEducation.mockResolvedValue({})
    deleteEducation.mockResolvedValue({})

    createCertification.mockResolvedValue({})
    updateCertification.mockResolvedValue({})
    deleteCertification.mockResolvedValue({})

    createCandidateLanguage.mockResolvedValue({})
    updateCandidateLanguage.mockResolvedValue({})
    deleteCandidateLanguage.mockResolvedValue({})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('loads and displays professional profile data', async () => {
    const user = userEvent.setup()
    getCandidateProfessionalProfile.mockResolvedValue(profileWithData)

    render(<CandidateProfessionalProfile />)

    await selectSection(user, 'workExperiences')

    expect(await screen.findByText('Software Developer')).toBeInTheDocument()
    expect(screen.getByText('Acme')).toBeInTheDocument()

    await selectSection(user, 'educations')
    expect(screen.getByText('University of Amsterdam')).toBeInTheDocument()

    await selectSection(user, 'certifications')
    expect(screen.getByText('AWS Certified Developer')).toBeInTheDocument()

    await selectSection(user, 'languages')
    expect(screen.getByText('English')).toBeInTheDocument()
  })

  it('shows empty states when no profile data exists', async () => {
    const user = userEvent.setup()

    render(<CandidateProfessionalProfile />)

    await selectSection(user, 'workExperiences')

    expect(
      await screen.findByText('professionalProfile.empty'),
    ).toBeInTheDocument()
  })

  it('loads the professional profile when the component mounts', async () => {
    render(<CandidateProfessionalProfile />)

    await waitFor(() => {
      expect(getCandidateProfessionalProfile).toHaveBeenCalledTimes(1)
    })
  })

  it('shows an error when loading the profile fails', async () => {
    getCandidateProfessionalProfile.mockRejectedValue(
      new Error('Network error'),
    )

    render(<CandidateProfessionalProfile />)

    expect(
      await screen.findByText('Network error'),
    ).toBeInTheDocument()
  })

  it('opens the work experience form when adding an experience', async () => {
    const user = userEvent.setup()

    render(<CandidateProfessionalProfile />)

    const toggle = await screen.findByRole('button', {
      name: 'professionalProfile.title',
    })
    await user.click(toggle)

    await selectSection(user, 'workExperiences')

    await user.click(
      screen.getByRole('button', { name: 'professionalProfile.add' }),
    )

    expect(
      screen.getByLabelText('professionalProfile.fields.jobTitle'),
    ).toBeInTheDocument()

    expect(
      screen.getByLabelText('professionalProfile.fields.companyName'),
    ).toBeInTheDocument()
  })

  it.each([
    ['educations', 'institutionName'],
    ['certifications', 'certificationName'],
  ])('opens the %s form', async (section, field) => {
    const user = userEvent.setup()

    render(<CandidateProfessionalProfile />)

    await selectSection(user, section)

    await user.click(
      screen.getByRole('button', { name: 'professionalProfile.add' }),
    )

    expect(
      screen.getByLabelText(`professionalProfile.fields.${field}`),
    ).toBeInTheDocument()
  })

  // CREATE

  it.each(crudCases)(
    'creates a new $section entry',
    async ({ section, create, requiredFields }) => {
      const user = userEvent.setup()

      render(<CandidateProfessionalProfile />)

      await selectSection(user, section)

      await user.click(
        screen.getByRole('button', { name: 'professionalProfile.add' }),
      )

      for (const [field, value] of Object.entries(requiredFields)) {
        if (field === 'translations' && Array.isArray(value)) {
          const translation = value[0] as Record<string, string>
          for (const [translationField, translationValue] of Object.entries(
            translation,
          )) {
            if (translationField === 'locale' || translationValue == null) {
              continue
            }
            fireEvent.change(
              screen.getByLabelText(
                `professionalProfile.fields.${translationField}`,
              ),
              { target: { value: translationValue } },
            )
          }
          continue
        }

        fireEvent.change(
          screen.getByLabelText(
            field === 'name'
              ? 'professionalProfile.fields.certificationName'
              : `professionalProfile.fields.${field}`,
          ),
          { target: { value } },
        )
      }

      await user.click(
        screen.getByRole('button', { name: 'professionalProfile.save' }),
      )

      await waitFor(() => {
        expect(create).toHaveBeenCalledTimes(1)
        expect(create).toHaveBeenCalledWith(expect.objectContaining(requiredFields))
      })

      expect(getCandidateProfessionalProfile).toHaveBeenCalledTimes(2)
    },
  )

  it('creates a language entry from the inline form', async () => {
    const user = userEvent.setup()

    render(<CandidateProfessionalProfile />)
    await selectSection(user, 'languages')

    fireEvent.change(
      screen.getByPlaceholderText('professionalProfile.fields.language'),
      { target: { value: 'Dutch' } },
    )
    await user.selectOptions(screen.getByRole('combobox'), 'FLUENT')
    await user.click(
      screen.getByRole('button', { name: 'professionalProfile.add' }),
    )

    await waitFor(() => {
      expect(createCandidateLanguage).toHaveBeenCalledWith({
        language: 'Dutch',
        proficiency: 'FLUENT',
      })
    })
  })

  // UPDATE

  it.each(crudCases)(
    'updates an existing $section entry',
    async ({ section, item, update, updateField, updatedValue }) => {
      const user = userEvent.setup()

      getCandidateProfessionalProfile.mockResolvedValueOnce(
        profileFor(
          section as keyof typeof emptyProfile,
          item as unknown as Record<string, unknown>,
        ),
      )

      render(<CandidateProfessionalProfile />)

      await selectSection(user, section)

      await user.click(
        screen.getByRole('button', { name: 'professionalProfile.edit' }),
      )

      const label =
        updateField === 'name'
          ? 'professionalProfile.fields.certificationName'
          : `professionalProfile.fields.${updateField}`

      fireEvent.change(screen.getByLabelText(label), {
        target: { value: updatedValue },
      })

      await user.click(
        screen.getByRole('button', { name: 'professionalProfile.update' }),
      )

      await waitFor(() => {
        expect(update).toHaveBeenCalledTimes(1)
        expect(update).toHaveBeenCalledWith(
          item.id,
          expect.objectContaining({
            ...(section === 'workExperiences'
              ? {
                  translations: [
                    expect.objectContaining({ [updateField]: updatedValue }),
                  ],
                }
              : { [updateField]: updatedValue }),
          }),
        )
      })

      expect(getCandidateProfessionalProfile).toHaveBeenCalledTimes(2)
    },
  )

  it('updates a language entry from its actions menu', async () => {
    const user = userEvent.setup()
    const item = profileWithData.languages[0]
    getCandidateProfessionalProfile.mockResolvedValueOnce(
      profileFor('languages', item as unknown as Record<string, unknown>),
    )

    render(<CandidateProfessionalProfile />)
    await selectSection(user, 'languages')
    await user.click(
      screen.getByRole('button', { name: 'candidateSkills.actions English' }),
    )
    await user.click(
      screen.getByRole('menuitem', { name: 'candidateSkills.edit' }),
    )

    fireEvent.change(screen.getAllByRole('textbox')[1], {
      target: { value: 'Dutch' },
    })
    await user.click(
      screen.getByRole('button', { name: 'candidateSkills.save' }),
    )

    await waitFor(() => {
      expect(updateCandidateLanguage).toHaveBeenCalledWith(
        item.id,
        expect.objectContaining({ language: 'Dutch' }),
      )
    })
  })

  // DELETE

  it.each(crudCases)(
    'deletes an existing $section entry after confirmation',
    async ({ section, item, remove }) => {
      const user = userEvent.setup()
      vi.spyOn(window, 'confirm').mockReturnValue(true)

      getCandidateProfessionalProfile.mockResolvedValueOnce(
        profileFor(
          section as keyof typeof emptyProfile,
          item as unknown as Record<string, unknown>,
        ),
      )

      render(<CandidateProfessionalProfile />)

      await selectSection(user, section)

      await user.click(
        screen.getByRole('button', { name: 'professionalProfile.delete' }),
      )

      await waitFor(() => {
        expect(remove).toHaveBeenCalledTimes(1)
        expect(remove).toHaveBeenCalledWith(item.id)
      })

      expect(window.confirm).toHaveBeenCalledTimes(1)
      expect(getCandidateProfessionalProfile).toHaveBeenCalledTimes(2)
    },
  )

  it('deletes a language entry after confirmation', async () => {
    const user = userEvent.setup()
    const item = profileWithData.languages[0]
    getCandidateProfessionalProfile.mockResolvedValueOnce(
      profileFor('languages', item as unknown as Record<string, unknown>),
    )

    render(<CandidateProfessionalProfile />)
    await selectSection(user, 'languages')
    await user.click(
      screen.getByRole('button', { name: 'candidateSkills.actions English' }),
    )
    await user.click(
      screen.getByRole('menuitem', { name: 'candidateSkills.delete' }),
    )
    await user.click(screen.getByRole('button', { name: 'common.delete' }))

    await waitFor(() => {
      expect(deleteCandidateLanguage).toHaveBeenCalledWith(item.id)
    })
  })

  it('does not delete an entry when confirmation is cancelled', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(false)

    getCandidateProfessionalProfile.mockResolvedValueOnce(
      profileFor('workExperiences', profileWithData.workExperiences[0]),
    )

    render(<CandidateProfessionalProfile />)

    await selectSection(user, 'workExperiences')

    await user.click(
      screen.getByRole('button', { name: 'professionalProfile.delete' }),
    )

    expect(deleteWorkExperience).not.toHaveBeenCalled()
  })
})
