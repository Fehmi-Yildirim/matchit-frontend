import CandidateCvBuilder from '../features/candidate/CandidateCvBuilder'
import { useTranslation } from '../i18n/useTranslation'

export default function CandidateCareerToolsPage() {
  const { t } = useTranslation()

  return (
    <main className="page-container">
      <header className="page-header">
        <h1>{t('profile.careerTools')}</h1>
      </header>

      <CandidateCvBuilder />
    </main>
  )
}
