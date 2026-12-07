import { useEffect, useState } from 'react'
import { appLoading } from '../../services/api/appLoading'
import { useAuth } from '../auth/useAuth'
import DemoReel from '../demo-reel/components/DemoReel'
import { useTranslation } from '../../i18n/useTranslation'
import './AppLoadingExperience.css'

const STARTUP_DURATION = 6000

function AppLoadingExperience() {
    const { t } = useTranslation()
    const { user } = useAuth()

    const [isLoading, setIsLoading] = useState(false)
    const [phase, setPhase] = useState<'startup' | 'reel'>('startup')

    useEffect(() => {
        return appLoading.subscribe((loading) => {
            setIsLoading(loading)

            if (loading) {
                setPhase('startup')
            }
        })
    }, [])

    useEffect(() => {
        if (!isLoading) {
            return
        }

        const timer = window.setTimeout(() => {
            setPhase((current) =>
                current === 'startup' ? 'reel' : 'startup',
            )
        }, phase === 'startup' ? STARTUP_DURATION : 9000)

        return () => window.clearTimeout(timer)
    }, [isLoading, phase])

    if (!isLoading) {
        return null
    }

    return (
        <div
            className="app-loading-overlay"
            role="status"
            aria-live="polite"
        >
            <div className="app-loading-panel">
                {phase === 'startup' ? (
                    <>
                        <div className="app-loading-spinner" />

                        <span className="app-loading-eyebrow">
                            MATCHIT PLATFORM
                        </span>

                        <h2>{t('landing.demoStartup.title')}</h2>

                        <p>
                            {t('landing.demoStartup.description')}
                        </p>

                        <div className="app-loading-services">
                            {(['render', 'neon', 'github'] as const).map(
                                (service) => (
                                    <div className="demo-service" key={service}>
                                        <span
                                            className={`demo-service-indicator ${service === 'github' ? 'idle' : 'active'
                                                }`}
                                        />

                                        <div>
                                            <strong>
                                                {t(`landing.demoStartup.${service}.name`)}
                                            </strong>

                                            <span>
                                                {t(
                                                    `landing.demoStartup.${service}.description`,
                                                )}
                                            </span>
                                        </div>

                                        <span className="demo-service-status">
                                            {t(`landing.demoStartup.${service}.status`)}
                                        </span>
                                    </div>
                                ),
                            )}
                        </div>

                        <div className="app-loading-progress">
                            <span />
                        </div>
                    </>
                ) : (
                    <DemoReel
                        isActive={isLoading}
                        role={
                            user?.role === 'RECRUITER'
                                ? 'RECRUITER'
                                : 'CANDIDATE'
                        }
                        interval={3000}
                    />
                )}
            </div>
        </div>
    )
}

export default AppLoadingExperience
