import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from '../../i18n/useTranslation'
import { submitContactRequest } from './contact.api'
import type {
  CommercialContactCategory,
  CompanySize,
  DesiredNextStep,
  NonCommercialContactCategory,
} from './contact.types'
import './ContactForm.css'

type RequestType = 'COMMERCIAL' | 'NON_COMMERCIAL'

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

export default function ContactForm() {
  const { t } = useTranslation()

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

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const categories =
    requestType === 'COMMERCIAL'
      ? commercialCategories
      : nonCommercialCategories

  function handleRequestTypeChange(value: RequestType) {
    setRequestType(value)
    setCategory('')
    setCompanyName('')
    setCompanySize('')
    setDesiredNextStep('')
    setError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(false)

    const normalizedName = name.trim()
    const normalizedEmail = email.trim()
    const normalizedSubject = subject.trim()
    const normalizedMessage = message.trim()

    if (
      !normalizedName ||
      !normalizedEmail ||
      !normalizedSubject ||
      !normalizedMessage ||
      !category
    ) {
      setError(t('contact.validation.required'))
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError(t('contact.validation.invalidEmail'))
      return
    }

    if (
      normalizedName.length > 100 ||
      normalizedEmail.length > 254 ||
      normalizedSubject.length < 3 ||
      normalizedSubject.length > 150 ||
      normalizedMessage.length < 10 ||
      normalizedMessage.length > 5000
    ) {
      setError(t('contact.validation.invalidLength'))
      return
    }

    const normalizedCompanyName = companyName.trim()

    if (
      requestType === 'COMMERCIAL' &&
      (!normalizedCompanyName || !companySize || !desiredNextStep)
    ) {
      setError(t('contact.validation.companyFieldsRequired'))
      return
    }

    setIsLoading(true)

    try {
      if (requestType === 'COMMERCIAL') {
        await submitContactRequest({
          requestType: 'COMMERCIAL',
          category: category as CommercialContactCategory,
          name: normalizedName,
          email: normalizedEmail,
          subject: normalizedSubject,
          message: normalizedMessage,
          companyName: normalizedCompanyName,
          companySize: companySize as CompanySize,
          desiredNextStep: desiredNextStep as DesiredNextStep,
        })
      } else {
        await submitContactRequest({
          requestType: 'NON_COMMERCIAL',
          category: category as NonCommercialContactCategory,
          name: normalizedName,
          email: normalizedEmail,
          subject: normalizedSubject,
          message: normalizedMessage,
        })
      }

      setSuccess(true)
      setName('')
      setEmail('')
      setSubject('')
      setMessage('')
      setCompanyName('')
      setCompanySize('')
      setDesiredNextStep('')
      setCategory('')
    } catch {
      setError(t('contact.submitError'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <fieldset disabled={isLoading || success}>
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
          onChange={(event) => setCategory(event.target.value)}
          required
        >
          <option value="">{t('contact.selectCategory')}</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {t(`contact.categories.${item}`)}
            </option>
          ))}
        </select>
      </div>

      <div className="contact-form-field">
        <label htmlFor="contact-name">{t('contact.name')}</label>
        <input
          id="contact-name"
          name="name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={100}
          autoComplete="name"
          required
        />
      </div>

      <div className="contact-form-field">
        <label htmlFor="contact-email">{t('contact.email')}</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          maxLength={254}
          autoComplete="email"
          required
        />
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
              onChange={(event) => setCompanyName(event.target.value)}
              maxLength={150}
              required
            />
          </div>

          <div className="contact-form-field">
            <label htmlFor="contact-company-size">
              {t('contact.companySize')}
            </label>
            <select
              id="contact-company-size"
              value={companySize}
              onChange={(event) =>
                setCompanySize(event.target.value as CompanySize)
              }
              required
            >
              <option value="">{t('contact.selectCompanySize')}</option>
              {companySizes.map((size) => (
                <option key={size} value={size}>
                  {t(`contact.companySizes.${size}`)}
                </option>
              ))}
            </select>
          </div>

          <div className="contact-form-field">
            <label htmlFor="contact-next-step">
              {t('contact.desiredNextStep')}
            </label>
            <select
              id="contact-next-step"
              value={desiredNextStep}
              onChange={(event) =>
                setDesiredNextStep(event.target.value as DesiredNextStep)
              }
              required
            >
              <option value="">{t('contact.selectNextStep')}</option>
              {nextSteps.map((step) => (
                <option key={step} value={step}>
                  {t(`contact.nextSteps.${step}`)}
                </option>
              ))}
            </select>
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
          onChange={(event) => setSubject(event.target.value)}
          minLength={3}
          maxLength={150}
          required
        />
      </div>

      <div className="contact-form-field">
        <label htmlFor="contact-message">{t('contact.message')}</label>
        <textarea
          id="contact-message"
          name="message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          minLength={10}
          maxLength={5000}
          rows={7}
          required
        />
      </div>

      {error && (
        <p className="contact-form-error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="contact-form-success" role="status">
          {t('contact.submitSuccess')}
        </p>
      )}

      {!success && (
        <button type="submit" disabled={isLoading}>
          {isLoading ? t('contact.submitting') : t('contact.submit')}
        </button>
      )}
    </form>
  )
}
