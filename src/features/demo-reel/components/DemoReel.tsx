import { useEffect, useState } from 'react'
import { candidateSlides } from '../slides/candidateSlides'
import { recruiterSlides } from '../slides/recruiterSlides'
import type {
    DemoReelProps,
    DemoReelSlide,
} from '../types/demo-reel.types'
import { useTranslation } from '../../../i18n/useTranslation'
import './DemoReel.css'

function DemoReel({ isActive, role, interval = 3000 }: DemoReelProps) {
    const { t } = useTranslation()

    const slides: DemoReelSlide[] =
        role === 'CANDIDATE'
            ? candidateSlides
            : role === 'RECRUITER'
                ? recruiterSlides
                : []

    const [currentIndex, setCurrentIndex] = useState(0)

    useEffect(() => {
        setCurrentIndex(0)

        if (!isActive || !role || slides.length === 0) {
            return
        }

        const timer = window.setInterval(() => {
            setCurrentIndex((current) => (current + 1) % slides.length)
        }, interval)

        return () => window.clearInterval(timer)
    }, [isActive, role, interval, slides.length])

    if (!isActive || !role || slides.length === 0) {
        return null
    }

    const currentSlide = slides[currentIndex]

    return (
        <section className="demo-reel" aria-label="MatchIT product preview">
            <div className="demo-reel__content">
                <div className="demo-reel__intro">
                    <span className="demo-reel__eyebrow">
                        MATCHIT PLATFORM
                    </span>

                    <h2 className="demo-reel__title">
                        {t(currentSlide.titleKey)}
                    </h2>

                    <p className="demo-reel__description">
                        {t(currentSlide.descriptionKey)}
                    </p>
                </div>

                <div
                    className="demo-reel__preview"
                    key={`${role}-${currentSlide.id}`}
                    aria-hidden="true"
                >
                    <div className="demo-reel__window">
                        <div className="demo-reel__window-header">
                            <div className="demo-reel__brand">
                                <span className="demo-reel__brand-mark">
                                    M
                                </span>
                                <span>MatchIT</span>
                            </div>

                            <div className="demo-reel__window-actions">
                                <span />
                                <span />
                                <span />
                            </div>
                        </div>

                        <div className="demo-reel__window-body">
                            <aside className="demo-reel__sidebar">
                                <span className="demo-reel__sidebar-logo" />
                                <span className="is-active" />
                                <span />
                                <span />
                                <span />
                            </aside>

                            <div
                                className={`demo-reel__mock-content demo-reel__mock-content--${currentSlide.id}`}
                            >
                                <div className="demo-reel__mock-heading">
                                    <span />
                                    <span />
                                </div>

                                {currentSlide.id === 'jobs' && (
                                    <div className="demo-reel__job-grid">
                                        <div className="demo-reel__job-card">
                                            <span className="demo-reel__mock-icon" />
                                            <span className="demo-reel__line demo-reel__line--long" />
                                            <span className="demo-reel__line" />
                                            <span className="demo-reel__mock-tag" />
                                        </div>
                                        <div className="demo-reel__job-card">
                                            <span className="demo-reel__mock-icon" />
                                            <span className="demo-reel__line demo-reel__line--long" />
                                            <span className="demo-reel__line" />
                                            <span className="demo-reel__mock-tag" />
                                        </div>
                                        <div className="demo-reel__job-card">
                                            <span className="demo-reel__mock-icon" />
                                            <span className="demo-reel__line demo-reel__line--long" />
                                            <span className="demo-reel__line" />
                                            <span className="demo-reel__mock-tag" />
                                        </div>
                                    </div>
                                )}

                                {currentSlide.id === 'matches' && (
                                    <div className="demo-reel__match-list">
                                        <div className="demo-reel__match-card">
                                            <span className="demo-reel__avatar" />
                                            <div>
                                                <span className="demo-reel__line demo-reel__line--long" />
                                                <span className="demo-reel__line" />
                                            </div>
                                            <span className="demo-reel__match-score" />
                                        </div>
                                        <div className="demo-reel__match-card">
                                            <span className="demo-reel__avatar" />
                                            <div>
                                                <span className="demo-reel__line demo-reel__line--long" />
                                                <span className="demo-reel__line" />
                                            </div>
                                            <span className="demo-reel__match-score" />
                                        </div>
                                        <div className="demo-reel__match-card">
                                            <span className="demo-reel__avatar" />
                                            <div>
                                                <span className="demo-reel__line demo-reel__line--long" />
                                                <span className="demo-reel__line" />
                                            </div>
                                            <span className="demo-reel__match-score" />
                                        </div>
                                    </div>
                                )}

                                {currentSlide.id === 'applications' && (
                                    <div className="demo-reel__application-list">
                                        <div className="demo-reel__application-row">
                                            <span className="demo-reel__avatar" />
                                            <span className="demo-reel__line demo-reel__line--long" />
                                            <span className="demo-reel__status" />
                                        </div>
                                        <div className="demo-reel__application-row">
                                            <span className="demo-reel__avatar" />
                                            <span className="demo-reel__line demo-reel__line--long" />
                                            <span className="demo-reel__status demo-reel__status--muted" />
                                        </div>
                                        <div className="demo-reel__application-row">
                                            <span className="demo-reel__avatar" />
                                            <span className="demo-reel__line demo-reel__line--long" />
                                            <span className="demo-reel__status" />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="demo-reel__pagination">
                    {slides.map((slide, index) => (
                        <span
                            key={slide.id}
                            className={
                                index === currentIndex
                                    ? 'demo-reel__pagination-dot is-active'
                                    : 'demo-reel__pagination-dot'
                            }
                        />
                    ))}
                </div>
            </div>
        </section>
    )
}

export default DemoReel
