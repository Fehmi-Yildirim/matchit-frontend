import { useState } from 'react'
import ContactForm from '../features/contact/ContactForm'
import { useTranslation } from '../i18n/useTranslation'
import './ContactPage.css'

export default function ContactPage() {
  const { t } = useTranslation()
  const [isSubmitted, setIsSubmitted] = useState(false)

  return (
    <div className="contact-page">
      <div className="contact-page__container">
        <header className="contact-page__header">
          <h1>{t('contact.title')}</h1>
          {!isSubmitted && <p>{t('contact.description')}</p>}
        </header>

        <ContactForm onSuccess={() => setIsSubmitted(true)} />
      </div>
    </div>
  )
}
