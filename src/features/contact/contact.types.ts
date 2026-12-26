import type { Language } from '../../i18n'

export type ContactRequestType = 'COMMERCIAL' | 'NON_COMMERCIAL'

export type CommercialContactCategory =
  'PRODUCT_DEMO' | 'EXTENDED_TRIAL' | 'PRICING' | 'PURCHASE' | 'PARTNERSHIP'

export type NonCommercialContactCategory =
  'TECHNICAL_SUPPORT' | 'ACCOUNT_ISSUE' | 'FEEDBACK' | 'GENERAL' | 'PRIVACY'

export type CompanySize = '1-10' | '11-50' | '51-200' | '200+'

export type DesiredNextStep = 'DEMO' | 'TRIAL' | 'PRICING_PROPOSAL' | 'CONTACT'

interface ContactRequestBase {
  language: Language
  name: string
  email: string
  subject: string
  message: string
}

export interface CommercialContactRequest extends ContactRequestBase {
  requestType: 'COMMERCIAL'
  category: CommercialContactCategory
  companyName: string
  companySize: CompanySize
  desiredNextStep: DesiredNextStep
}

export interface NonCommercialContactRequest extends ContactRequestBase {
  requestType: 'NON_COMMERCIAL'
  category: NonCommercialContactCategory
}

export type CreateContactRequest =
  CommercialContactRequest | NonCommercialContactRequest

export interface CreateContactResponse {
  message: string
}
