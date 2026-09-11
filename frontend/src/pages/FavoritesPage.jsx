import { useCallback, useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import api, { downloadBookFile, extractErrorMessage, readBlobError } from '../api'
import { objectFrom, pageFrom } from '../utils/normalize'
import { useAuth } from '../context/AuthContext'
import BookCard from '../components/BookCard'
import BookCardSkeleton from '../components/BookCardSkeleton'
import BookModal from '../components/BookModal'
import Pagination from '../components/Pagination'
import ErrorBanner from '../components/ErrorBanner'

const PAGE_SIZE = 20

export default function FavoritesPage() {
  const { t, i18n } = useTranslation()
  const { user, loading: authLoading } = useAuth()
  const location = useLocation()
  const [booksData, setBooksData] = useState({ results: [], count: 0, totalPages: 1 })
  const [page, setPage] = useState(1)
  const [selectedBook, setSelectedBook] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const lang = i18n.language

  const loadFavorites = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const res = await api.get('/books/favorites/', { params: { lang, page, page_size: PAGE_SIZE } })
      setBooksData(pageFrom(res.data, PAGE_SIZE))
      setError('')
    } catch (err) {
      setError(extractErrorMessage(err, t('favoritesLoadFailed')))
      setBooksData({ results: [], count: 0, totalPages: 1 })
    } finally {
      setLoading(false)
    }
  }, [user, lang, page, t])

  useEffect(() => { loadFavorites() }, [loadFavorites])

  // Removing the last favorite on a page would otherwise leave an empty grid.
  useEffect(() => {
    if (!loading && page > booksData.totalPages) setPage(booksData.totalPages)
  }, [loading, page, booksData.totalPages])

  const openBook = async (book) => {
    try {
      await api.post(`/books/${book.id}/track_open/`).catch(() => {})
      const res = await api.get(`/books/${book.id}/`, { params: { lang } })
      setSelectedBook(objectFrom(res.data))
    } catch (err) {
      setError(extractErrorMessage(err, t('bookOpenFailed')))
    }
  }

  const downloadBook = async (bookId) => {
    try {
      await downloadBookFile(bookId)
      loadFavorites()
    } catch (err) {
      setError(await readBlobError(err, t('downloadFailed')))
    }
  }

  const toggleFavorite = async (book) => {
    try {
      const res = await api.post(`/books/${book.id}/favorite/`)
      const { is_favorite, favorite_count } = res.data
      setSelectedBook((prev) => (prev?.id === book.id ? { ...prev, is_favorite, favorite_count } : prev))
      setBooksData((prev) => (
        is_favorite
          ? { ...prev, results: prev.results.map((item) => (item.id === book.id ? { ...item, is_favorite, favorite_count } : item)) }
          : {
              ...prev,
              count: Math.max(0, (prev.count || 0) - 1),
              totalPages: Math.max(1, Math.ceil(Math.max(0, (prev.count || 0) - 1) / PAGE_SIZE)),
              results: prev.results.filter((item) => item.id !== book.id),
            }
      ))
    } catch (err) {
      setError(extractErrorMessage(err, t('favoriteUpdateFailed')))
    }
  }

  if (authLoading) {
    return <div className="page-space"><div className="container empty-box">{t('loading')}</div></div>
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return (
    <div className="catalog-page page-space favorites-page">
      <div className="container">
        <div className="favorites-head">
          <h2 className="section-title">{t('favorites')}</h2>
          <p>{t('favoritesDescription')}</p>
        </div>

        {error && <ErrorBanner message={error} onRetry={loadFavorites} onDismiss={() => setError('')} />}

        {loading ? (
          <div className="books-grid books-grid-catalog">
            {Array.from({ length: 4 }).map((_, index) => <BookCardSkeleton key={index} />)}
          </div>
        ) : booksData.results.length ? (
          <>
            <div className="books-grid books-grid-catalog">
              {booksData.results.map((book) => (
                <BookCard key={book.id} book={book} onOpen={openBook} onFavorite={toggleFavorite} />
              ))}
            </div>
            <Pagination page={page} count={booksData.totalPages} disabled={loading} onChange={setPage} />
          </>
        ) : (
          <div className="empty-box">{t('favoritesEmpty')}</div>
        )}
      </div>

      <BookModal
        book={selectedBook}
        onClose={() => setSelectedBook(null)}
        onDownload={downloadBook}
        onFavorite={toggleFavorite}
      />
    </div>
  )
}
