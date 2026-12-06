import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../features/auth/useAuth'
import ErrorState from '../components/feedback/ErrorState'
import { getLocalizedPath } from '../i18n/routing'

function RecruiterRoute() {
    const location = useLocation()
    const {
        user,
        isAuthenticated,
        isLoading,
        companyStatus,
        refreshCompanyStatus,
    } = useAuth()

    if (isLoading) {
        return null
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace state={{ from: location }} />
    }

    if (user?.role !== 'RECRUITER') {
        return <Navigate to="/dashboard" replace />
    }

    const isCompanyPage =
        location.pathname.replace(/\/$/, '').endsWith('/recruiter/company')

    // De bedrijfspagina moet bereikbaar blijven om de registratie
    // te kunnen uitvoeren.
    if (isCompanyPage || companyStatus === 'not-required') {
        return <Outlet />
    }

    if (companyStatus === 'loading') {
        return null
    }

    if (companyStatus === 'error') {
        return (
            <ErrorState
                title="Company status unavailable"
                message="We couldn't verify your company registration. Please try again."
                onRetry={() => void refreshCompanyStatus()}
            />
        )
    }

    if (companyStatus === 'missing') {
        const language = location.pathname.startsWith('/nl') ? 'nl' : 'en'

        return (
            <Navigate
                to={getLocalizedPath('/recruiter/company', language)}
                replace
            />
        )
    }

    return <Outlet />
}

export default RecruiterRoute
