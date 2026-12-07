import { useEffect, useState } from 'react'
import { apiLoading } from '../../services/api/apiLoading'
import { useAuth } from '../auth/useAuth'
import DemoReel from '../demo-reel/components/DemoReel'
import { useTranslation } from '../../i18n/useTranslation'
import './AppLoadingExperience.css'

const LOADING_DELAY = 5000
const STARTUP_DURATION = 11000
const REEL_DURATION = 9000

type LoadingPhase = 'startup' | 'reel'

function AppLoadingExperience() {
    const { t } = useTranslation()
    const { user } = useAuth()

    const [isLoading, setIsLoading] = useState(false)
    const [showOverlay, setShowOverlay] = useState(false)
    const [phase, setPhase] = useState<LoadingPhase>('startup')

    useEffect(() => {
        return apiLoading.subscribe(setIsLoading)
    }, [])

    useEffect(() => {
        if (!isLoading) {
            setShowOverlay(false)
            setPhase('startup')
            return
        }

        const timer = window.setTimeout(() => {
            setShowOverlay(true)
        }, LOADING_DELAY)

        return () => window.clearTimeout(timer)
    }, [isLoading])

    useEffect(() => {
        if (!isLoading || !showOverlay) {
            return
        }

        const duration =
            phase === 'startup' ? STARTUP_DURATION : REEL_DURATION

        const timer = window.setTimeout(() => {
            setPhase((current) =>
                current === 'startup' ? 'reel' : 'startup',
            )
        }, duration)

        return () => window.clearTimeout(timer)
    }, [isLoading, showOverlay, phase])

    if (!isLoading || !showOverlay) {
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

                        <p>{t('landing.demoStartup.description')}</p>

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
