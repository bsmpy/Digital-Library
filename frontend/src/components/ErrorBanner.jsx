import { FaExclamationTriangle, FaRedo, FaTimes } from 'react-icons/fa'
import { useTranslation } from 'react-i18next'

export default function ErrorBanner({ message, onRetry, onDismiss }) {
  const { t } = useTranslation()
  if (!message) return null

  return (
    <div className="error-banner" role="alert">
      <FaExclamationTriangle aria-hidden="true" />
      <p>{message}</p>
      <div className="error-banner-actions">
        {onRetry && (
          <button type="button" className="error-banner-btn" onClick={onRetry}>
            <FaRedo /> {t('retry')}
          </button>
        )}
        {onDismiss && (
          <button type="button" className="error-banner-close" onClick={onDismiss} aria-label={t('close')}>
            <FaTimes />
          </button>
        )}
      </div>
    </div>
  )
}
