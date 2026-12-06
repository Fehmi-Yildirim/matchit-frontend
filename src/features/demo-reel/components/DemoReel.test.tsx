import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import DemoReel from './DemoReel'
import { candidateSlides } from '../slides/candidateSlides'
import { recruiterSlides } from '../slides/recruiterSlides'

vi.mock('../../../i18n/useTranslation', () => ({
    useTranslation: () => ({
        t: (key: string) => key,
    }),
}))

describe('DemoReel', () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(() => {
        cleanup()
        vi.useRealTimers()
    })

    it('does not render when the demo is inactive', () => {
        const { container } = render(
            <DemoReel
                isActive={false}
                role="CANDIDATE"
                interval={3000}
            />,
        )

        expect(container.firstChild).toBeNull()
    })

    it('does not render when no role is provided', () => {
        const { container } = render(
            <DemoReel
                isActive={true}
                role={null}
                interval={3000}
            />,
        )

        expect(container.firstChild).toBeNull()
    })

    it('renders the first candidate slide', () => {
        render(
            <DemoReel
                isActive={true}
                role="CANDIDATE"
                interval={3000}
            />,
        )

        expect(
            screen.getByText(candidateSlides[0].titleKey),
        ).toBeTruthy()
    })

    it('renders the first recruiter slide', () => {
        render(
            <DemoReel
                isActive={true}
                role="RECRUITER"
                interval={3000}
            />,
        )

        expect(
            screen.getByText(recruiterSlides[0].titleKey),
        ).toBeTruthy()
    })

    it('automatically advances to the next candidate slide after 3 seconds', () => {
        render(
            <DemoReel
                isActive={true}
                role="CANDIDATE"
                interval={3000}
            />,
        )

        expect(
            screen.getByText(candidateSlides[0].titleKey),
        ).toBeTruthy()

        act(() => {
            vi.advanceTimersByTime(3000)
        })

        expect(
            screen.getByText(candidateSlides[1].titleKey),
        ).toBeTruthy()
    })

    it('automatically advances to the next recruiter slide after 3 seconds', () => {
        render(
            <DemoReel
                isActive={true}
                role="RECRUITER"
                interval={3000}
            />,
        )

        expect(
            screen.getByText(recruiterSlides[0].titleKey),
        ).toBeTruthy()

        act(() => {
            vi.advanceTimersByTime(3000)
        })

        expect(
            screen.getByText(recruiterSlides[1].titleKey),
        ).toBeTruthy()
    })

    it('stops advancing when the demo becomes inactive', () => {
        const { rerender } = render(
            <DemoReel
                isActive={true}
                role="CANDIDATE"
                interval={3000}
            />,
        )

        expect(
            screen.getByText(candidateSlides[0].titleKey),
        ).toBeTruthy()

        rerender(
            <DemoReel
                isActive={false}
                role="CANDIDATE"
                interval={3000}
            />,
        )

        act(() => {
            vi.advanceTimersByTime(6000)
        })

        expect(screen.queryByText(candidateSlides[1].titleKey)).toBeNull()
        expect(screen.queryByText(candidateSlides[2].titleKey)).toBeNull()
    })

    it('loops back to the first slide after the last slide', () => {
        render(
            <DemoReel
                isActive={true}
                role="CANDIDATE"
                interval={3000}
            />,
        )

        act(() => {
            vi.advanceTimersByTime(candidateSlides.length * 3000)
        })

        expect(
            screen.getByText(candidateSlides[0].titleKey),
        ).toBeTruthy()
    })
})
