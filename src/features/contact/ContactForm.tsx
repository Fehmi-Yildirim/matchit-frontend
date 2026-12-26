import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from '../../i18n/useTranslation'
import {
  email as emailValidator,
  maxLength,
  minLength,
  required,
  validate,
} from '../../validation/validators'
import type { ValidationError } from '../../validation/validationTypes'
import { submitContactRequest } from './contact.api'
import type {
  CommercialContactCategory,
  CompanySize,
  DesiredNextStep,
  NonCommercialContactCategory,
} from './contact.types'
import './ContactForm.css'

type RequestType = 'COMMERCIAL' | 'NON_COMMERCIAL'

type ContactField =
  | 'category'
  | 'name'
  | 'email'
  | 'companyName'
  | 'companySize'
  | 'desiredNextStep'
  | 'subject'
  | 'message'

const commercialCategories: CommercialContactCategory[] = [
  'PRODUCT_DEMO',
  'EXTENDED_TRIAL',
  'PRICING',
  'PURCHASE',
  'PARTNERSHIP',
]

const nonCommercialCategories: NonCommercialContactCategory[] = [
  'TECHNICAL_SUPPORT',
  'ACCOUNT_ISSUE',
  'FEEDBACK',
  'GENERAL',
  'PRIVACY',
]

const companySizes: CompanySize[] = ['1-10', '11-50', '51-200', '200+']

const nextSteps: DesiredNextStep[] = [
  'DEMO',
  'TRIAL',
  'PRICING_PROPOSAL',
  'CONTACT',
]

type ContactFormProps = {
  onSuccess: () => void
}

export default function ContactForm({ onSuccess }: ContactFormProps) {
  const { t, language } = useTranslation()

  const [requestType, setRequestType] = useState<RequestType>('NON_COMMERCIAL')
  const [category, setCategory] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [companySize, setCompanySize] = useState<CompanySize | ''>('')
  const [desiredNextStep, setDesiredNextStep] = useState<DesiredNextStep | ''>(
    '',
  )

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<ContactField, ValidationError>>
  >({})
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const categories =
    requestType === 'COMMERCIAL'
      ? commercialCategories
      : nonCommercialCategories

  function clearFieldError(field: ContactField) {
    setFieldErrors((current) => {
      if (!current[field]) {
        return current
      }

      const next = { ...current }
      delete next[field]

      return next
    })
  }

  function getValidationMessage(
    validationError: ValidationError,
    field: ContactField,
  ): string {
    switch (validationError.code) {
      case 'required': {
        const messages: Record<ContactField, string> = {
          category: t('contact.validation.categoryRequired'),
          name: t('contact.validation.nameRequired'),
          email: t('auth.emailRequired'),
          companyName: t('contact.validation.companyNameRequired'),
          companySize: t('contact.validation.companySizeRequired'),
          desiredNextStep: t('contact.validation.desiredNextStepRequired'),
          subject: t('contact.validation.subjectRequired'),
          message: t('contact.validation.messageRequired'),
        }

        return messages[field]
      }

      case 'invalidEmail':
        return t('auth.invalidEmail')

      case 'minLength':
        if (field === 'subject') {
          return t('contact.validation.subjectMinLength')
        }

        return t('contact.validation.messageMinLength')

      case 'maxLength': {
        const messages: Partial<Record<ContactField, string>> = {
          name: t('contact.validation.nameMaxLength'),
          email: t('contact.validation.emailMaxLength'),
          companyName: t('contact.validation.companyNameMaxLength'),
          subject: t('contact.validation.subjectMaxLength'),
          message: t('contact.validation.messageMaxLength'),
        }

        return messages[field] ?? ''
      }

      default:
        return ''
    }
  }

  function renderFieldError(field: ContactField) {
    const fieldError = fieldErrors[field]

    if (!fieldError) {
      return null
    }

    return (
      <p
        id={`contact-${field}-error`}
        className="contact-form-field-error"
        role="alert"
      >
        {getValidationMessage(fieldError, field)}
      </p>
    )
  }

  function handleRequestTypeChange(value: RequestType) {
    setRequestType(value)
    setCategory('')
    setCompanyName('')
    setCompanySize('')
    setDesiredNextStep('')
    setFieldErrors({})
    setError(null)
    setSuccess(false)
  }

  function validateFields(): boolean {
    const normalizedName = name.trim()
    const normalizedEmail = email.trim()
    const normalizedSubject = subject.trim()
    const normalizedMessage = message.trim()
    const normalizedCompanyName = companyName.trim()

    const errors: Partial<Record<ContactField, ValidationError>> = {
      category: validate(category, [required]),
      name: validate(normalizedName, [required, maxLength(100)]),
      email: validate(normalizedEmail, [
        required,
        emailValidator,
        maxLength(254),
      ]),
      subject: validate(normalizedSubject, [
        required,
        minLength(3),
        maxLength(150),
      ]),
      message: validate(normalizedMessage, [
        required,
        minLength(10),
        maxLength(5000),
      ]),
    }

    if (requestType === 'COMMERCIAL') {
      errors.companyName = validate(normalizedCompanyName, [
        required,
        maxLength(150),
      ])
      errors.companySize = validate(companySize, [required])
      errors.desiredNextStep = validate(desiredNextStep, [required])
    }

    setFieldErrors(errors)

    return !Object.values(errors).some(Boolean)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(false)

    if (!validateFields()) {
      return
    }

    const normalizedName = name.trim()
    const normalizedEmail = email.trim()
    const normalizedSubject = subject.trim()
    const normalizedMessage = message.trim()

    setIsLoading(true)

    try {
      if (requestType === 'COMMERCIAL') {
        await submitContactRequest({
          requestType: 'COMMERCIAL',
          language,
          category: category as CommercialContactCategory,
          name: normalizedName,
          email: normalizedEmail,
          subject: normalizedSubject,
          message: normalizedMessage,
          companyName: companyName.trim(),
          companySize: companySize as CompanySize,
          desiredNextStep: desiredNextStep as DesiredNextStep,
        })
      } else {
        await submitContactRequest({
          requestType: 'NON_COMMERCIAL',
          language,
          category: category as NonCommercialContactCategory,
          name: normalizedName,
          email: normalizedEmail,
          subject: normalizedSubject,
          message: normalizedMessage,
        })
      }

      setSuccess(true)
      onSuccess()

      setName('')
      setEmail('')
      setSubject('')
      setMessage('')
      setCompanyName('')
      setCompanySize('')
      setDesiredNextStep('')
      setCategory('')
      setFieldErrors({})
    } catch {
      setError(t('contact.submitError'))
    } finally {
      setIsLoading(false)
    }
  }

  if (success) {
    return (
      <p className="contact-form-success" role="status">
        {t('contact.submitSuccess')}
      </p>
    )
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit} noValidate>
      <fieldset disabled={isLoading}>
        <legend>{t('contact.requestType')}</legend>

        <label>
          <input
            type="radio"
            name="requestType"
            value="NON_COMMERCIAL"
            checked={requestType === 'NON_COMMERCIAL'}
            onChange={() => handleRequestTypeChange('NON_COMMERCIAL')}
          />
          {t('contact.nonCommercial')}
        </label>

        <label>
          <input
            type="radio"
            name="requestType"
            value="COMMERCIAL"
            checked={requestType === 'COMMERCIAL'}
            onChange={() => handleRequestTypeChange('COMMERCIAL')}
          />
          {t('contact.commercial')}
        </label>
      </fieldset>

      <div className="contact-form-field">
        <label htmlFor="contact-category">{t('contact.category')}</label>
        <select
          id="contact-category"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value)
            clearFieldError('category')
          }}
          aria-invalid={Boolean(fieldErrors.category)}
          aria-describedby={
            fieldErrors.category ? 'contact-category-error' : undefined
          }
        >
          <option value="">{t('contact.selectCategory')}</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {t(`contact.categories.${item}`)}
            </option>
          ))}
        </select>
        {renderFieldError('category')}
      </div>

      <div className="contact-form-field">
        <label htmlFor="contact-name">{t('contact.name')}</label>
        <input
          id="contact-name"
          name="name"
          type="text"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            clearFieldError('name')
          }}
          maxLength={100}
          autoComplete="name"
          aria-invalid={Boolean(fieldErrors.name)}
          aria-describedby={fieldErrors.name ? 'contact-name-error' : undefined}
        />
        {renderFieldError('name')}
      </div>

      <div className="contact-form-field">
        <label htmlFor="contact-email">{t('contact.email')}</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            clearFieldError('email')
          }}
          maxLength={254}
          autoComplete="email"
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={
            fieldErrors.email ? 'contact-email-error' : undefined
          }
        />
        {renderFieldError('email')}
      </div>

      {requestType === 'COMMERCIAL' && (
        <>
          <div className="contact-form-field">
            <label htmlFor="contact-company">{t('contact.companyName')}</label>
            <input
              id="contact-company"
              name="companyName"
              type="text"
              value={companyName}
              onChange={(event) => {
                setCompanyName(event.target.value)
                clearFieldError('companyName')
              }}
              maxLength={150}
              aria-invalid={Boolean(fieldErrors.companyName)}
              aria-describedby={
                fieldErrors.companyName
                  ? 'contact-companyName-error'
                  : undefined
              }
            />
            {renderFieldError('companyName')}
          </div>

          <div className="contact-form-field">
            <label htmlFor="contact-company-size">
              {t('contact.companySize')}
            </label>
            <select
              id="contact-company-size"
              value={companySize}
              onChange={(event) => {
                setCompanySize(event.target.value as CompanySize | '')
                clearFieldError('companySize')
              }}
              aria-invalid={Boolean(fieldErrors.companySize)}
              aria-describedby={
                fieldErrors.companySize
                  ? 'contact-companySize-error'
                  : undefined
              }
            >
              <option value="">{t('contact.selectCompanySize')}</option>
              {companySizes.map((size) => (
                <option key={size} value={size}>
                  {t(`contact.companySizes.${size}`)}
                </option>
              ))}
            </select>
            {renderFieldError('companySize')}
          </div>

          <div className="contact-form-field">
            <label htmlFor="contact-next-step">
              {t('contact.desiredNextStep')}
            </label>
            <select
              id="contact-next-step"
              value={desiredNextStep}
              onChange={(event) => {
                setDesiredNextStep(event.target.value as DesiredNextStep | '')
                clearFieldError('desiredNextStep')
              }}
              aria-invalid={Boolean(fieldErrors.desiredNextStep)}
              aria-describedby={
                fieldErrors.desiredNextStep
                  ? 'contact-desiredNextStep-error'
                  : undefined
              }
            >
              <option value="">{t('contact.selectNextStep')}</option>
              {nextSteps.map((step) => (
                <option key={step} value={step}>
                  {t(`contact.nextSteps.${step}`)}
                </option>
              ))}
            </select>
            {renderFieldError('desiredNextStep')}
          </div>
        </>
      )}

      <div className="contact-form-field">
        <label htmlFor="contact-subject">{t('contact.subject')}</label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          value={subject}
          onChange={(event) => {
            setSubject(event.target.value)
            clearFieldError('subject')
          }}
          minLength={3}
          maxLength={150}
          aria-invalid={Boolean(fieldErrors.subject)}
          aria-describedby={
            fieldErrors.subject ? 'contact-subject-error' : undefined
          }
        />
        {renderFieldError('subject')}
      </div>

      <div className="contact-form-field">
        <label htmlFor="contact-message">{t('contact.message')}</label>
        <textarea
          id="contact-message"
          name="message"
          value={message}
          onChange={(event) => {
            setMessage(event.target.value)
            clearFieldError('message')
          }}
          minLength={10}
          maxLength={5000}
          rows={7}
          aria-invalid={Boolean(fieldErrors.message)}
          aria-describedby={
            fieldErrors.message ? 'contact-message-error' : undefined
          }
        />
        {renderFieldError('message')}
      </div>

      {error && (
        <p className="contact-form-error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" disabled={isLoading}>
        {isLoading ? t('contact.submitting') : t('contact.submit')}
      </button>
    </form>
  )
}
