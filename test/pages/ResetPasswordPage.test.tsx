import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ResetPasswordPage from '../../src/pages/ResetPasswordPage'
import { resetPassword } from '../../src/features/auth/auth.api'
import { I18nProvider } from '../../src/i18n/context'

vi.mock('../../src/features/auth/auth.api', () => ({
  resetPassword: vi.fn(),
}))

const mockedResetPassword = vi.mocked(resetPassword)

function renderResetPasswordPage(
  initialEntry = '/reset-password?token=test-token',
) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <I18nProvider>
        <ResetPasswordPage />
      </I18nProvider>
    </MemoryRouter>,
  )
}

describe('ResetPasswordPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the reset password form', () => {
    renderResetPasswordPage()

    expect(
      screen.getByRole('heading', { name: 'Reset your password' }),
    ).toBeInTheDocument()

    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByLabelText('Confirm password')).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Reset password' }),
    ).toBeInTheDocument()
  })

  it('displays an error when the reset token is missing', () => {
    renderResetPasswordPage('/reset-password')

    expect(screen.getByRole('alert')).toHaveTextContent(
      'The password reset link is invalid or missing.',
    )

    expect(mockedResetPassword).not.toHaveBeenCalled()
  })

  it('does not submit a password shorter than eight characters', async () => {
    const user = userEvent.setup()

    renderResetPasswordPage()

    await user.type(screen.getByLabelText('Password'), 'short')
    await user.type(screen.getByLabelText('Confirm password'), 'short')
    await user.click(screen.getByRole('button', { name: 'Reset password' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Password must be at least 8 characters.',
    )
    expect(mockedResetPassword).not.toHaveBeenCalled()
  })

  it('displays an error when the passwords do not match', async () => {
    const user = userEvent.setup()

    renderResetPasswordPage()

    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm password'), 'different123')

    await user.click(screen.getByRole('button', { name: 'Reset password' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The passwords do not match.',
    )

    expect(mockedResetPassword).not.toHaveBeenCalled()
  })

  it('submits the new password and displays the success message', async () => {
    const user = userEvent.setup()

    mockedResetPassword.mockResolvedValue({
      message: 'Your password has been reset successfully.',
    })

    renderResetPasswordPage()

    await user.type(screen.getByLabelText('Password'), 'newPassword123')
    await user.type(screen.getByLabelText('Confirm password'), 'newPassword123')

    await user.click(screen.getByRole('button', { name: 'Reset password' }))

    await waitFor(() => {
      expect(mockedResetPassword).toHaveBeenCalledWith({
        token: 'test-token',
        newPassword: 'newPassword123',
      })
    })

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Your password has been reset successfully.',
    )

    expect(
      screen.getByRole('link', { name: 'Back to login' }),
    ).toBeInTheDocument()
  })

  it('displays an error when the API request fails', async () => {
    const user = userEvent.setup()

    mockedResetPassword.mockRejectedValue(new Error('Request failed'))

    renderResetPasswordPage()

    await user.type(screen.getByLabelText('Password'), 'newPassword123')
    await user.type(screen.getByLabelText('Confirm password'), 'newPassword123')

    await user.click(screen.getByRole('button', { name: 'Reset password' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unable to reset your password. The reset link may be invalid or expired.',
    )
  })
})
