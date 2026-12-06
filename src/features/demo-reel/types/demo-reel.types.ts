
import type { DemoLoginRole } from '../../../types/auth'
import type { TranslationKey } from '../../../i18n'

export type DemoReelRole = DemoLoginRole

export interface DemoReelSlide {
    id: string
    titleKey: TranslationKey
    descriptionKey: TranslationKey
    route: string
}

export interface DemoReelProps {
    isActive: boolean
    role: DemoReelRole | null
    interval?: number
}
