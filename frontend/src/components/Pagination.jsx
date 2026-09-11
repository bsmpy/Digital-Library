import { FaChevronLeft, FaChevronRight } from 'react-icons/fa'
import { useTranslation } from 'react-i18next'

export default function Pagination({ page, count, onChange, disabled = false }) {
  const { t } = useTranslation()
  if (!count || count <= 1) return null

  return (
    <nav className="pagination-row" aria-label={t('page')}>
      <button
        type="button"
        disabled={disabled || page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label={t('back')}
      >
        <FaChevronLeft /> {t('back')}
      </button>
      <span>{t('page')} {page} / {count}</span>
      <button
        type="button"
        disabled={disabled || page >= count}
        onClick={() => onChange(page + 1)}
        aria-label={t('next')}
      >
        {t('next')} <FaChevronRight />
      </button>
    </nav>
  )
}
