import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ForgotPasswordPage from '../../src/pages/ForgotPasswordPage'
import { forgotPassword } from '../../src/features/auth/auth.api'
import { I18nProvider } from '../../src/i18n/context'

vi.mock('../../src/features/auth/auth.api', () => ({
  forgotPassword: vi.fn(),
}))

const mockedForgotPassword = vi.mocked(forgotPassword)

function renderForgotPasswordPage() {
  return render(
    <MemoryRouter>
      <I18nProvider>
        <ForgotPasswordPage />
      </I18nProvider>
    </MemoryRouter>,
  )
}

describe('ForgotPasswordPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the forgot password form', () => {
    renderForgotPasswordPage()

    expect(
      screen.getByRole('heading', { name: 'Forgot your password?' }),
    ).toBeInTheDocument()

    expect(screen.getByLabelText('Email')).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Send reset link' }),
    ).toBeInTheDocument()
  })

  it('does not submit an invalid email address', async () => {
    const user = userEvent.setup()

    renderForgotPasswordPage()

    await user.type(screen.getByLabelText('Email'), 'invalid-email')

    expect(screen.getByLabelText('Email')).toBeInvalid()
    expect(mockedForgotPassword).not.toHaveBeenCalled()
  })

  it('submits a valid email and displays the generic success message', async () => {
    const user = userEvent.setup()

    mockedForgotPassword.mockResolvedValue({
      message: 'Password reset request received.',
    })

    renderForgotPasswordPage()

    await user.type(screen.getByLabelText('Email'), 'test@example.com')

    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    await waitFor(() => {
      expect(mockedForgotPassword).toHaveBeenCalledWith({
        email: 'test@example.com',
      })
    })

    expect(await screen.findByRole('status')).toHaveTextContent(
      'If an account exists for this email address, a password reset link has been sent.',
    )
  })

  it('displays an error when the API request fails', async () => {
    const user = userEvent.setup()

    mockedForgotPassword.mockRejectedValue(new Error('Request failed'))

    renderForgotPasswordPage()

    await user.type(screen.getByLabelText('Email'), 'test@example.com')

    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unable to request a password reset. Please try again.',
    )
  })
})
