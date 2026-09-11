import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FaArrowLeft, FaSearch } from 'react-icons/fa'

export default function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <div className="page-space info-page">
      <div className="container narrow-card info-wrapper not-found-wrapper">
        <div className="not-found-code">404</div>
        <h2 className="section-title">{t('notFoundTitle')}</h2>
        <p>{t('notFoundText')}</p>
        <div className="not-found-actions">
          <Link className="primary-btn" to="/"><FaArrowLeft /> {t('backToLibrary')}</Link>
          <Link className="secondary-btn" to="/catalog"><FaSearch /> {t('catalog')}</Link>
        </div>
      </div>
    </div>
  )
}
