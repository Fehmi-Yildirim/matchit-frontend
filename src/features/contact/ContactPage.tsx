import ContactForm from './ContactForm'
import { useTranslation } from '../../i18n/useTranslation'
import './ContactPage.css'

export default function ContactPage() {
  const { t } = useTranslation()

  return (
    <main className="contact-page">
      <div className="contact-page__container">
        <header className="contact-page__header">
          <h1>{t('contact.title')}</h1>
          <p>{t('contact.description')}</p>
        </header>

        <ContactForm />
      </div>
    </main>
  )
}
