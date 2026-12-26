import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ContactForm from '../../../src/features/contact/ContactForm'
import { submitContactRequest } from '../../../src/features/contact/contact.api'
import { RouteI18nProvider } from '../../../src/i18n/context'

vi.mock('../../../src/features/contact/contact.api', () => ({
  submitContactRequest: vi.fn(),
}))

const mockedSubmitContactRequest = vi.mocked(submitContactRequest)

function renderContactForm(path = '/en/contact') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <RouteI18nProvider>
        <ContactForm onSuccess={() => {}} />
      </RouteI18nProvider>
    </MemoryRouter>,
  )
}

function getField<T extends HTMLElement>(id: string): T {
  const field = document.getElementById(id)

  if (!field) {
    throw new Error(`Expected form field "${id}" to exist.`)
  }

  return field as T
}

async function fillBaseFields(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(
    getField<HTMLSelectElement>('contact-category'),
    'GENERAL',
  )

  await user.type(getField<HTMLInputElement>('contact-name'), 'Test User')

  await user.type(
    getField<HTMLInputElement>('contact-email'),
    'test@example.org',
  )

  await user.type(
    getField<HTMLInputElement>('contact-subject'),
    'General contact request',
  )

  await user.type(
    getField<HTMLTextAreaElement>('contact-message'),
    'I would like to get in touch with the MatchIT team.',
  )
}

describe('ContactForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the contact form', () => {
    renderContactForm()

    expect(document.querySelector('form.contact-form')).toBeInTheDocument()

    expect(getField<HTMLInputElement>('contact-name')).toBeInTheDocument()

    expect(getField<HTMLInputElement>('contact-email')).toBeInTheDocument()

    expect(getField<HTMLSelectElement>('contact-category')).toBeInTheDocument()

    expect(getField<HTMLInputElement>('contact-subject')).toBeInTheDocument()

    expect(getField<HTMLTextAreaElement>('contact-message')).toBeInTheDocument()

    expect(
      document.querySelector(
        'input[name="requestType"][value="NON_COMMERCIAL"]',
      ),
    ).toBeChecked()

    expect(
      screen.getByRole('button', { name: /contact|send|submit/i }),
    ).toBeInTheDocument()
  })

  it('displays company fields when commercial is selected', async () => {
    const user = userEvent.setup()

    renderContactForm()

    const commercialOption = document.querySelector(
      'input[name="requestType"][value="COMMERCIAL"]',
    )

    expect(commercialOption).not.toBeNull()

    await user.click(commercialOption as HTMLInputElement)

    expect(getField<HTMLInputElement>('contact-company')).toBeInTheDocument()

    expect(
      getField<HTMLSelectElement>('contact-company-size'),
    ).toBeInTheDocument()

    expect(getField<HTMLSelectElement>('contact-next-step')).toBeInTheDocument()

    expect(
      getField<HTMLSelectElement>('contact-category').querySelector(
        'option[value="PRODUCT_DEMO"]',
      ),
    ).toBeInTheDocument()
  })

  it('hides company fields when non-commercial is selected', async () => {
    const user = userEvent.setup()

    renderContactForm()

    const commercialOption = document.querySelector(
      'input[name="requestType"][value="COMMERCIAL"]',
    )

    await user.click(commercialOption as HTMLInputElement)

    expect(getField<HTMLInputElement>('contact-company')).toBeInTheDocument()

    const nonCommercialOption = document.querySelector(
      'input[name="requestType"][value="NON_COMMERCIAL"]',
    )

    await user.click(nonCommercialOption as HTMLInputElement)

    expect(document.getElementById('contact-company')).not.toBeInTheDocument()

    expect(
      document.getElementById('contact-company-size'),
    ).not.toBeInTheDocument()

    expect(document.getElementById('contact-next-step')).not.toBeInTheDocument()
  })

  it('does not submit when required fields are missing', async () => {
    const user = userEvent.setup()

    renderContactForm()

    await user.click(
      screen.getByRole('button', { name: /contact|send|submit/i }),
    )

    expect(mockedSubmitContactRequest).not.toHaveBeenCalled()
  })

  it('submits a valid non-commercial request', async () => {
    const user = userEvent.setup()

    mockedSubmitContactRequest.mockResolvedValue({
      message: 'Contact request received.',
    })

    renderContactForm()

    await fillBaseFields(user)

    await user.click(
      screen.getByRole('button', { name: /contact|send|submit/i }),
    )

    await waitFor(() => {
      expect(mockedSubmitContactRequest).toHaveBeenCalledWith({
        requestType: 'NON_COMMERCIAL',
        language: 'en',
        category: 'GENERAL',
        name: 'Test User',
        email: 'test@example.org',
        subject: 'General contact request',
        message: 'I would like to get in touch with the MatchIT team.',
      })
    })

    expect(mockedSubmitContactRequest).toHaveBeenCalledTimes(1)

    expect(await screen.findByRole('status')).toBeInTheDocument()
  })

  it('submits the active Dutch language with a non-commercial request', async () => {
    const user = userEvent.setup()

    mockedSubmitContactRequest.mockResolvedValue({
      message: 'Contact request received.',
    })

    renderContactForm('/nl/contact')

    await fillBaseFields(user)

    await user.click(screen.getByRole('button', { name: /bericht versturen/i }))

    await waitFor(() => {
      expect(mockedSubmitContactRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          requestType: 'NON_COMMERCIAL',
          language: 'nl',
        }),
      )
    })
  })

  it('submits a valid commercial request', async () => {
    const user = userEvent.setup()

    mockedSubmitContactRequest.mockResolvedValue({
      message: 'Contact request received.',
    })

    renderContactForm()

    const commercialOption = document.querySelector(
      'input[name="requestType"][value="COMMERCIAL"]',
    )

    await user.click(commercialOption as HTMLInputElement)

    await user.selectOptions(
      getField<HTMLSelectElement>('contact-category'),
      'PRODUCT_DEMO',
    )

    await user.type(getField<HTMLInputElement>('contact-name'), 'Test User')

    await user.type(
      getField<HTMLInputElement>('contact-email'),
      'test@example.org',
    )

    await user.type(
      getField<HTMLInputElement>('contact-company'),
      'Example Company',
    )

    await user.selectOptions(
      getField<HTMLSelectElement>('contact-company-size'),
      '11-50',
    )

    await user.selectOptions(
      getField<HTMLSelectElement>('contact-next-step'),
      'DEMO',
    )

    await user.type(
      getField<HTMLInputElement>('contact-subject'),
      'Product demonstration',
    )

    await user.type(
      getField<HTMLTextAreaElement>('contact-message'),
      'We would like to schedule a product demonstration.',
    )

    await user.click(
      screen.getByRole('button', { name: /contact|send|submit/i }),
    )

    await waitFor(() => {
      expect(mockedSubmitContactRequest).toHaveBeenCalledWith({
        requestType: 'COMMERCIAL',
        language: 'en',
        category: 'PRODUCT_DEMO',
        name: 'Test User',
        email: 'test@example.org',
        subject: 'Product demonstration',
        message: 'We would like to schedule a product demonstration.',
        companyName: 'Example Company',
        companySize: '11-50',
        desiredNextStep: 'DEMO',
      })
    })

    expect(mockedSubmitContactRequest).toHaveBeenCalledTimes(1)

    expect(await screen.findByRole('status')).toBeInTheDocument()
  })

  it('displays an error when the API request fails', async () => {
    const user = userEvent.setup()

    mockedSubmitContactRequest.mockRejectedValue(new Error('Request failed'))

    renderContactForm()

    await fillBaseFields(user)

    await user.click(
      screen.getByRole('button', { name: /contact|send|submit/i }),
    )

    expect(await screen.findByRole('alert')).toBeInTheDocument()

    expect(mockedSubmitContactRequest).toHaveBeenCalledTimes(1)
  })

  it('shows the success state after successful submission', async () => {
    const user = userEvent.setup()

    mockedSubmitContactRequest.mockResolvedValue({
      message: 'Contact request received.',
    })

    renderContactForm()

    await fillBaseFields(user)

    await user.click(
      screen.getByRole('button', { name: /contact|send|submit/i }),
    )

    expect(await screen.findByRole('status')).toBeInTheDocument()
    expect(document.querySelector('form.contact-form')).not.toBeInTheDocument()
    expect(document.getElementById('contact-name')).not.toBeInTheDocument()
  })
})
