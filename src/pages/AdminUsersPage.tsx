import { useCallback, useEffect, useState } from 'react'
import ActionMenu, {
  type ActionMenuItem,
} from '../components/ActionMenu/ActionMenu'
import ConfirmDialog from '../components/ConfirmDialog/ConfirmDialog'
import Pagination from '../components/Pagination/Pagination'
import {
  deactivateUser,
  deleteUser,
  getUsers,
  reactivateUser,
  updateUser,
} from '../features/admin/admin.api'
import { useAuth } from '../features/auth/useAuth'
import { LOCALES } from '../i18n'
import { useTranslation } from '../i18n/useTranslation'
import { ApiError } from '../services/api/apiError'
import {
  USER_ROLES,
  USER_STATUSES,
  type User,
  type UserRole,
  type UserStatus,
} from '../types/user'
import './AdminUsersPage.css'

const ITEMS_PER_PAGE = 10

type UserAction = 'deactivate' | 'reactivate' | 'delete'

interface PendingAction {
  user: User
  action: UserAction
}

function AdminUsersPage() {
  const { language, t } = useTranslation()
  const { user: currentUser } = useAuth()

  const [users, setUsers] = useState<User[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null)
  const [updatedField, setUpdatedField] = useState<{
    userId: string
    field: 'role' | 'status'
  } | null>(null)

  const activeAdminCount = users.filter(
    (user) =>
      user.role === USER_ROLES.ADMIN && user.status === USER_STATUSES.ACTIVE,
  ).length

  const isCurrentUserAdmin = currentUser?.role === USER_ROLES.ADMIN

  const isCurrentUserActiveAdmin =
    isCurrentUserAdmin && currentUser?.status === USER_STATUSES.ACTIVE

  const paginatedUsers = users.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  )

  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil(users.length / ITEMS_PER_PAGE))

    if (currentPage > lastPage) {
      setCurrentPage(lastPage)
    }
  }, [currentPage, users.length])

  const refreshUsers = useCallback(async () => {
    try {
      const loadedUsers = await getUsers()
      setUsers(loadedUsers)
      setError(null)
    } catch (error) {
      setError(
        error instanceof ApiError ? error.message : t('adminUsers.loadError'),
      )
    }
  }, [t])

  const loadUsers = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const loadedUsers = await getUsers()
      setUsers(loadedUsers)
      setCurrentPage(1)
    } catch (error) {
      setError(
        error instanceof ApiError ? error.message : t('adminUsers.loadError'),
      )
    } finally {
      setIsLoading(false)
    }
  }, [t])

  useEffect(() => {
    void loadUsers()
  }, [loadUsers])

  const handleRoleChange = async (user: User, role: UserRole) => {
    if (isCurrentUserAdmin && user.id === currentUser?.id) {
      return
    }

    setError(null)
    setUpdatedField(null)
    setUpdatingUserId(user.id)

    try {
      await updateUser(user.id, { role })
      await refreshUsers()

      setUpdatedField({
        userId: user.id,
        field: 'role',
      })

      window.setTimeout(() => {
        setUpdatedField((current) =>
          current?.userId === user.id && current.field === 'role'
            ? null
            : current,
        )
      }, 2000)
    } catch (error) {
      setError(
        error instanceof ApiError ? error.message : t('adminUsers.updateError'),
      )
      await refreshUsers()
    } finally {
      setUpdatingUserId(null)
    }
  }

  const handleStatusChange = async (user: User, status: UserStatus) => {
    if (
      (isCurrentUserAdmin && user.id === currentUser?.id) ||
      status === USER_STATUSES.INACTIVE ||
      status === USER_STATUSES.DELETED
    ) {
      return
    }

    setError(null)
    setUpdatedField(null)
    setUpdatingUserId(user.id)

    try {
      await updateUser(user.id, { status })
      await refreshUsers()

      setUpdatedField({
        userId: user.id,
        field: 'status',
      })

      window.setTimeout(() => {
        setUpdatedField((current) =>
          current?.userId === user.id && current.field === 'status'
            ? null
            : current,
        )
      }, 2000)
    } catch (error) {
      setError(
        error instanceof ApiError ? error.message : t('adminUsers.updateError'),
      )
      await refreshUsers()
    } finally {
      setUpdatingUserId(null)
    }
  }

  const openConfirmation = (user: User, action: UserAction) => {
    if (updatingUserId !== null) {
      return
    }

    setError(null)
    setPendingAction({ user, action })
  }

  const closeConfirmation = () => {
    if (updatingUserId !== null) {
      return
    }

    setPendingAction(null)
  }

  const confirmAction = async () => {
    if (!pendingAction || updatingUserId !== null) {
      return
    }

    const { user, action } = pendingAction

    if (
      action === 'delete' &&
      isCurrentUserActiveAdmin &&
      user.id === currentUser?.id &&
      activeAdminCount <= 1
    ) {
      setError(t('adminUsers.selfDeleteDisabled'))
      setPendingAction(null)
      return
    }

    if (
      (action === 'deactivate' || action === 'reactivate') &&
      isCurrentUserAdmin &&
      user.id === currentUser?.id
    ) {
      setError(t('adminUsers.selfStatusChangeDisabled'))
      setPendingAction(null)
      return
    }

    setError(null)
    setUpdatingUserId(user.id)

    try {
      if (action === 'deactivate') {
        await deactivateUser(user.id)
      } else if (action === 'reactivate') {
        await reactivateUser(user.id)
      } else {
        await deleteUser(user.id)
      }

      setPendingAction(null)
      await refreshUsers()
    } catch (error) {
      setError(
        error instanceof ApiError
          ? error.message
          : action === 'delete'
            ? t('adminUsers.deleteError')
            : t('adminUsers.updateError'),
      )

      setPendingAction(null)
      await refreshUsers()
    } finally {
      setUpdatingUserId(null)
    }
  }

  const getConfirmationContent = () => {
    if (!pendingAction) {
      return {
        title: '',
        message: '',
        confirmLabel: '',
      }
    }

    const { user, action } = pendingAction

    if (action === 'deactivate') {
      return {
        title: t('adminUsers.deactivateTitle'),
        message: `${t('adminUsers.deactivateConfirmation')} ${user.email}`,
        confirmLabel: t('adminUsers.deactivate'),
      }
    }

    if (action === 'reactivate') {
      return {
        title: t('adminUsers.reactivateTitle'),
        message: `${t('adminUsers.reactivateConfirmation')} ${user.email}`,
        confirmLabel: t('adminUsers.reactivate'),
      }
    }

    return {
      title: t('adminUsers.permanentDeleteTitle'),
      message: `${t('adminUsers.permanentDeleteConfirmation')} ${user.email}`,
      confirmLabel: t('adminUsers.permanentDelete'),
    }
  }

  const confirmation = getConfirmationContent()
  const locale = LOCALES[language]

  if (isLoading) {
    return <div>{t('adminUsers.loading')}</div>
  }

  return (
    <>
      <div className="admin-users-header">
        <h1>{t('adminUsers.title')}</h1>
      </div>

      {error && <p role="alert">{error}</p>}

      {users.length === 0 ? (
        <p>{t('adminUsers.noUsers')}</p>
      ) : (
        <>
          <div className="admin-users-table-wrapper">
            <table className="admin-users-table">
              <thead>
                <tr>
                  <th>{t('common.email')}</th>
                  <th>{t('common.role')}</th>
                  <th>{t('common.status')}</th>
                  <th>{t('common.created')}</th>
                  <th>{t('common.actions')}</th>
                </tr>
              </thead>

              <tbody>
                {paginatedUsers.map((user) => {
                  const isOwnAccount = user.id === currentUser?.id

                  const isSelfDeleteDisabled =
                    isCurrentUserActiveAdmin &&
                    isOwnAccount &&
                    activeAdminCount <= 1

                  const isSelfManagementDisabled =
                    isCurrentUserAdmin && isOwnAccount

                  const isInactive =
                    user.status === USER_STATUSES.INACTIVE ||
                    user.status === USER_STATUSES.DELETED

                  const actions: ActionMenuItem[] = []

                  if (!isOwnAccount && !isInactive) {
                    actions.push({
                      label: t('adminUsers.deactivate'),
                      onClick: () => openConfirmation(user, 'deactivate'),
                      disabled: updatingUserId !== null,
                    })
                  }

                  if (!isOwnAccount && isInactive) {
                    actions.push({
                      label: t('adminUsers.reactivate'),
                      onClick: () => openConfirmation(user, 'reactivate'),
                      disabled: updatingUserId !== null,
                    })
                  }

                  if (!isSelfDeleteDisabled) {
                    actions.push({
                      label: t('adminUsers.permanentDelete'),
                      onClick: () => openConfirmation(user, 'delete'),
                      destructive: true,
                      disabled: updatingUserId !== null,
                    })
                  }

                  return (
                    <tr key={user.id}>
                      <td>{user.email}</td>

                      <td>
                        <span className="admin-users-select-wrapper">
                          <select
                            value={user.role}
                            disabled={
                              updatingUserId === user.id ||
                              isSelfManagementDisabled
                            }
                            onChange={(event) =>
                              void handleRoleChange(
                                user,
                                event.target.value as UserRole,
                              )
                            }
                          >
                            <option value={USER_ROLES.CANDIDATE}>
                              {t('common.candidate')}
                            </option>
                            <option value={USER_ROLES.RECRUITER}>
                              {t('common.recruiter')}
                            </option>
                            <option value={USER_ROLES.ADMIN}>
                              {t('common.admin')}
                            </option>
                          </select>

                          {isSelfManagementDisabled && (
                            <span
                              className="admin-users-tooltip"
                              title={t('adminUsers.selfRoleChangeDisabled')}
                              aria-label={t(
                                'adminUsers.selfRoleChangeDisabled',
                              )}
                              role="img"
                            >
                              ⓘ
                            </span>
                          )}

                          {updatedField?.userId === user.id &&
                            updatedField.field === 'role' && (
                              <span
                                className="admin-users-update-success"
                                aria-label={t('accessibility.updateSuccessful')}
                                title={t('accessibility.updateSuccessful')}
                              >
                                ✓
                              </span>
                            )}
                        </span>
                      </td>

                      <td>
                        <span className="admin-users-select-wrapper">
                          <select
                            value={user.status}
                            disabled={
                              updatingUserId === user.id ||
                              isSelfManagementDisabled ||
                              isInactive
                            }
                            onChange={(event) =>
                              void handleStatusChange(
                                user,
                                event.target.value as UserStatus,
                              )
                            }
                          >
                            <option value={USER_STATUSES.ACTIVE}>
                              {t('common.active')}
                            </option>
                            <option value={USER_STATUSES.PENDING}>
                              {t('common.pending')}
                            </option>
                            <option value={USER_STATUSES.SUSPENDED}>
                              {t('common.suspended')}
                            </option>

                            {user.status === USER_STATUSES.INACTIVE && (
                              <option value={USER_STATUSES.INACTIVE}>
                                {t('common.inactive')}
                              </option>
                            )}

                            {user.status === USER_STATUSES.DELETED && (
                              <option value={USER_STATUSES.DELETED}>
                                {t('common.inactive')}
                              </option>
                            )}
                          </select>

                          {isSelfManagementDisabled && (
                            <span
                              className="admin-users-tooltip"
                              title={t('adminUsers.selfStatusChangeDisabled')}
                              aria-label={t(
                                'adminUsers.selfStatusChangeDisabled',
                              )}
                              role="img"
                            >
                              ⓘ
                            </span>
                          )}

                          {updatedField?.userId === user.id &&
                            updatedField.field === 'status' && (
                              <span
                                className="admin-users-update-success"
                                aria-label={t('accessibility.updateSuccessful')}
                                title={t('accessibility.updateSuccessful')}
                              >
                                ✓
                              </span>
                            )}
                        </span>
                      </td>

                      <td>
                        {new Date(user.createdAt).toLocaleDateString(locale)}
                      </td>

                      <td>
                        {isSelfDeleteDisabled ? (
                          <span
                            className="admin-users-tooltip"
                            title={t('adminUsers.selfDeleteDisabled')}
                            aria-label={t('adminUsers.selfDeleteDisabled')}
                            role="img"
                          >
                            ⓘ
                          </span>
                        ) : (
                          <ActionMenu
                            ariaLabel={`${t('common.actions')} - ${user.email}`}
                            actions={actions}
                          />
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalItems={users.length}
            itemsPerPage={ITEMS_PER_PAGE}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      <ConfirmDialog
        open={pendingAction !== null}
        title={confirmation.title}
        message={confirmation.message}
        confirmLabel={confirmation.confirmLabel}
        cancelLabel={t('common.cancel')}
        destructive={pendingAction?.action === 'delete'}
        onConfirm={() => void confirmAction()}
        onCancel={closeConfirmation}
      />
    </>
  )
}

export default AdminUsersPage
