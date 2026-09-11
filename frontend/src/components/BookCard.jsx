import { FaBook, FaChartBar, FaDownload, FaEye, FaHeart, FaRegHeart } from 'react-icons/fa'
import { useTranslation } from 'react-i18next'
import BookCover from './BookCover'

export default function BookCard({ book, onOpen, onFavorite }) {
  const { t } = useTranslation()
  const isFavorite = Boolean(book.is_favorite)
  const title = book.title || book.title_uz || ''

  const open = () => onOpen?.(book)

  return (
    <article
      className="book-card"
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          open()
        }
      }}
    >
      <div className="book-cover-wrap">
        <BookCover src={book.cover_url} alt={title} className="book-cover" />
        <div className="book-rating">★ {Number(book.rating || 0).toFixed(1)}</div>
        <button
          className={`favorite-btn ${isFavorite ? 'active' : ''}`}
          type="button"
          aria-pressed={isFavorite}
          title={isFavorite ? t('removeFromFavorites') : t('addToFavorites')}
          aria-label={isFavorite ? t('removeFromFavorites') : t('addToFavorites')}
          onClick={(e) => {
            e.stopPropagation()
            onFavorite?.(book)
          }}
        >
          {isFavorite ? <FaHeart /> : <FaRegHeart />}
        </button>
      </div>
      <div className="book-body">
        <h4 title={title}>{title}</h4>
        <p className="book-author">{book.author || '—'}</p>
        <div className="book-stats-grid book-stats-grid-four">
          <span title={t('opened')}><FaEye /> {book.open_count || 0}</span>
          <span title={t('downloads')}><FaDownload /> {book.download_count || 0}</span>
          <span title={t('favorites')}><FaHeart /> {book.favorite_count || 0}</span>
          <span title={t('pages')}><FaBook /> {book.pages_count || 0}</span>
        </div>
        <button
          className="primary-btn card-btn"
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            open()
          }}
        >
          <FaChartBar /> {t('open')}
        </button>
      </div>
    </article>
  )
}
