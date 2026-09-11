import { useEffect, useMemo, useState } from 'react'
import { FaBookOpen, FaDownload, FaExternalLinkAlt, FaTimes, FaEye, FaHeart, FaRegHeart } from 'react-icons/fa'
import { useTranslation } from 'react-i18next'
import { apiUrl } from '../config'
import BookCover from './BookCover'

// Auto-generated notes that the catalog already shows elsewhere; repeating them
// inside the modal was pure noise.
const GENERIC_NOTES = new Set([
  'Kitobning to‘liq matni bilan tanishish istagida bo‘lsangiz, Axborot-resurs markaziga tashrif buyurishingiz mumkin.',
  'Axborot-resurslar markazida mavjud',
  'Если вы хотите ознакомиться с полным текстом книги, вы можете посетить Информационно-ресурсный центр.',
  'Доступно в информационно-ресурсном центре',
  'If you would like to read the full text of the book, you may visit the Information Resource Center.',
  'Available at the Information Resource Center',
])

function WarningModal({ message, onClose, onRead }) {
  const { t } = useTranslation()

  return (
    <div className="modal-overlay nested-modal-overlay" onClick={onClose}>
      <div className="warning-modal" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header-row compact">
          <h3>{t('restrictedDownloadTitle')}</h3>
          <button className="icon-btn" type="button" onClick={onClose} aria-label={t('close')}><FaTimes /></button>
        </div>
        <p className="warning-modal-text">{message}</p>
        <div className="warning-modal-actions">
          <button className="secondary-btn" type="button" onClick={onClose}>{t('close')}</button>
          <button className="primary-btn" type="button" onClick={onRead}>{t('read')}</button>
        </div>
      </div>
    </div>
  )
}

export default function BookModal({ book, onClose, onDownload, onFavorite }) {
  const { t } = useTranslation()
  const [showWarning, setShowWarning] = useState(false)

  // Absolute URL: the SPA and the API live on different domains in production.
  const readUrl = useMemo(() => book?.read_url || (book ? apiUrl(`/books/${book.id}/read/`) : '#'), [book])

  useEffect(() => {
    if (!book) {
      setShowWarning(false)
      return undefined
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKeyDown)
    // Stop the page behind the modal from scrolling on touch devices.
    document.body.classList.add('modal-open')
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.classList.remove('modal-open')
    }
  }, [book, onClose])

  if (!book) return null

  const title = book.title || book.title_uz || ''
  const openLinks = Array.isArray(book.open_links) ? book.open_links.filter((item) => item?.url) : []
  const canDownload = Boolean(book.teacher_permission || book.can_download_full)
  const showNote = Boolean(book.modal_note) && !GENERIC_NOTES.has(book.modal_note)

  const handleDownload = () => {
    if (canDownload) {
      onDownload?.(book.id)
      return
    }
    setShowWarning(true)
  }

  const handleRead = () => {
    window.open(readUrl, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="book-modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header-row">
          <h2>{title}</h2>
          <button className="icon-btn" type="button" onClick={onClose} aria-label={t('close')}><FaTimes /></button>
        </div>
        <div className="modal-grid">
          <div>
            <BookCover src={book.cover_url} alt={title} className="modal-cover" />
          </div>
          <div>
            <h3>{title}</h3>
            <p className="modal-author">{book.author || '—'}</p>
            <div className="modal-rating">★ {Number(book.rating || 0).toFixed(1)}</div>
            <p className="modal-description">{book.description}</p>
            <div className="tags-row">
              {book.genre?.name && <span className="tag">{book.genre.name}</span>}
              <span className="tag">{t('pages')}: {book.pages_count || 0}</span>
            </div>
            <div className="modal-btns">
              <button className="primary-btn" type="button" onClick={handleDownload}><FaDownload /> {t('download')}</button>
              <button className="secondary-btn" type="button" onClick={handleRead}><FaBookOpen /> {t('read')}</button>
              <button
                className={`secondary-btn modal-favorite-btn ${book.is_favorite ? 'active' : ''}`}
                type="button"
                onClick={() => onFavorite?.(book)}
              >
                {book.is_favorite ? <FaHeart /> : <FaRegHeart />} {book.is_favorite ? t('saved') : t('addToFavorites')}
              </button>
            </div>
            <div className="modal-meta">
              <span>{t('year')}: {book.published_year || '—'}</span>
              <span>{t('language')}: {book.language || '—'}</span>
              <span title={t('opened')}><FaEye /> {book.open_count || 0}</span>
              <span title={t('downloads')}><FaDownload /> {book.download_count || 0}</span>
              <span title={t('favorites')}><FaHeart /> {book.favorite_count || 0}</span>
            </div>

            {showNote && <p className="modal-note">{book.modal_note}</p>}

            {book.open_links_enabled && openLinks.length > 0 && (
              <div className="open-links-section">
                <h4>{t('openLinksTitle')}</h4>
                <div className="open-links-list">
                  {openLinks.map((item, index) => (
                    <a
                      key={`${item.url}-${index}`}
                      className="open-link-btn"
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <FaExternalLinkAlt /> {item.label || `${t('openLink')} ${index + 1}`}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {showWarning && (
          <WarningModal
            message={book.description || t('modalNote')}
            onClose={() => setShowWarning(false)}
            onRead={() => {
              setShowWarning(false)
              handleRead()
            }}
          />
        )}
      </div>
    </div>
  )
}
