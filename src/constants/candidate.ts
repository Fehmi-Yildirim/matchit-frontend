import type { LanguageProficiency } from '../types/candidate'

export const EXPERIENCE_OPTIONS: number[] = Array.from(
  { length: 31 },
  (_, index) => index,
)

export const PROFICIENCY_LEVELS = [1, 2, 3, 4, 5] as const

export const DEFAULT_LANGUAGE_PROFICIENCY: LanguageProficiency = 'PROFESSIONAL'

export const LANGUAGE_PROFICIENCIES = [
  'BASIC',
  'CONVERSATIONAL',
  'PROFESSIONAL',
  'FLUENT',
  'NATIVE',
] as const
