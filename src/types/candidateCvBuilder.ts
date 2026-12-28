export type CvTemplateId =
  'modern' | 'executive' | 'minimal' | 'creative' | 'professional' | 'elegant'

export interface CvLayoutConfig {
  page: {
    width: number
    height: number
    marginTop: number
    marginRight: number
    marginBottom: number
    marginLeft: number
  }
  columns: {
    sidebarWidth: number
    gap: number
  }
  photo: {
    size: number
    borderWidth: number
    borderColor: string
    sidebarTop: number
    sidebarOffsetX: number
    sidebarGap: number
  }
  typography: {
    sectionHeadingSize: number
    itemHeadingSize: number
    metadataSize: number
    sidebarHeadingSize: number
    sidebarBodySize: number
    sidebarEmailSize: number
    lineGap: number
  }
  spacing: {
    sectionBefore: number
    sectionAfterDivider: number
    sectionAfterHeading: number
    itemDescriptionBefore: number
    experienceItemAfter: number
    educationItemAfter: number
    certificationItemAfter: number
  }
  contact: {
    iconSize: number
    iconGap: number
  }
}

export interface CvTemplate {
  id: CvTemplateId
  name: string
  accentColor: string
  fontSize: number
  fontFamily: 'Helvetica' | 'Times-Roman'
  layout: 'single-column' | 'two-column'
  headerAlignment: 'left' | 'center'
  headerFontSize: number
  sectionHeadingStyle: 'uppercase' | 'title-case'
  showSectionDivider: boolean
  layoutConfig: CvLayoutConfig
}

export type CvSectionId =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'certifications'
  | 'languages'

export interface CvPersonalInfo {
  firstName: string
  lastName: string
  email: string
  location: string | null
}

export interface CvWorkExperience {
  jobTitle: string
  companyName: string
  employmentType: string | null
  startDate: string
  endDate: string | null
  isCurrent: boolean
  description: string | null
}

export interface CvEducation {
  institutionName: string
  degree: string | null
  fieldOfStudy: string | null
  startDate: string
  endDate: string | null
  description: string | null
}

export interface CvSkill {
  proficiencyLevel?: string
  yearsOfExperience?: number
  skill?: {
    name: string
    category: string
  }
  name?: string
}

export interface CvCertification {
  name: string
  issuingOrganization: string
  issueDate: string | null
  expirationDate: string | null
  credentialId: string | null
  credentialUrl: string | null
}

export interface CvLanguage {
  language: string
  proficiency: string
}

export interface CvProfile {
  personalInfo: CvPersonalInfo
  photoUrl: string | null
  headline: string | null
  summary: string | null
  workExperiences: CvWorkExperience[]
  educations: CvEducation[]
  certifications: CvCertification[]
  languages: CvLanguage[]
  skills: CvSkill[]
}

export interface CvBuilderData {
  profile: CvProfile
  templates: CvTemplate[]
}

export interface CvContentOverrides {
  headline?: string
  summaryTitle?: string
  summary?: string
  experience?: Partial<CvWorkExperience>[]
  education?: Partial<CvEducation>[]
  skills?: { name: string }[]
  certifications?: Partial<CvCertification>[]
  languages?: Partial<CvLanguage>[]
}

export interface CvBuilderOptions {
  template?: CvTemplateId
  sections?: CvSectionId[]
  includePhoto?: boolean
  includeEmploymentType?: boolean
  content?: CvContentOverrides
}

export interface CvPreview {
  template: CvTemplate
  sections: CvSectionId[]
  personalInfo: CvPersonalInfo
  photoUrl: string | null
  includePhoto: boolean
  includeEmploymentType: boolean
  headline: string | null
  summaryTitle: string
  summary: string | null
  workExperiences: CvWorkExperience[]
  educations: CvEducation[]
  skills: { name: string }[]
  certifications: CvCertification[]
  languages: CvLanguage[]
}
