import { useTranslation } from 'react-i18next'
import BookCard from './BookCard'
import BookCardSkeleton from './BookCardSkeleton'

export default function BookGridSection({ books = [], loading = false, onOpen, onFavorite }) {
  const { t } = useTranslation()

  return (
    <section className="books-section">
      <div className="container">
        <div className="books-header">
          <h3 className="section-title">{t('popularBooks')}</h3>
        </div>

        {loading && !books.length ? (
          <div className="books-grid books-grid-home">
            {Array.from({ length: 8 }).map((_, index) => <BookCardSkeleton key={index} />)}
          </div>
        ) : books.length ? (
          <div className="books-grid books-grid-home">
            {books.map((book) => (
              <BookCard key={book.id} book={book} onOpen={onOpen} onFavorite={onFavorite} />
            ))}
          </div>
        ) : (
          <div className="empty-box">{t('nothingFound')}</div>
        )}
      </div>
    </section>
  )
}
