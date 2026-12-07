import Layout from '../components/Layout'
import { RouteI18nProvider } from '../i18n/context'
import AppLoadingExperience from '../features/app-loading/AppLoadingExperience'

function App() {
  return (
    <RouteI18nProvider>
      <Layout />
      <AppLoadingExperience />
    </RouteI18nProvider>
  )
}

export default App
