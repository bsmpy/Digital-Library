import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import api, { downloadBookFile, extractErrorMessage, readBlobError } from '../api'
import { listFrom, objectFrom } from '../utils/normalize'
import Hero from '../components/Hero'
import GenreGrid from '../components/GenreGrid'
import BookGridSection from '../components/BookGridSection'
import InteractiveServices from '../components/InteractiveServices'
import StatsSection from '../components/StatsSection'
import BookModal from '../components/BookModal'
import ErrorBanner from '../components/ErrorBanner'
import { useAuth } from '../context/AuthContext'

export default function HomePage() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [genres, setGenres] = useState([])
  const [books, setBooks] = useState([])
  const [stats, setStats] = useState({})
  const [activeGenre, setActiveGenre] = useState('all')
  const [selectedBook, setSelectedBook] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const lang = i18n.language

  const loadGenres = useCallback(async () => {
    try {
      const res = await api.get('/genres/', { params: { lang, page_size: 100 } })
      setGenres(listFrom(res.data))
    } catch (err) {
      setError(extractErrorMessage(err, t('genresLoadFailed')))
    }
  }, [lang, t])

  const loadBooks = useCallback(async (genre) => {
    setLoading(true)
    try {
      const res = await api.get('/books/home/', { params: { lang, genre } })
      setBooks(listFrom(res.data))
      setError('')
    } catch (err) {
      setError(extractErrorMessage(err, t('booksLoadFailed')))
      setBooks([])
    } finally {
      setLoading(false)
    }
  }, [lang, t])

  const loadStats = useCallback(async () => {
    try {
      const res = await api.get('/books/stats/')
      setStats(objectFrom(res.data))
    } catch {
      // Statistics are decorative: never block the page because of them.
      setStats({})
    }
  }, [])

  useEffect(() => {
    loadGenres()
    loadStats()
  }, [loadGenres, loadStats])

  useEffect(() => {
    loadBooks(activeGenre)
  }, [loadBooks, activeGenre])

  const openBook = async (book) => {
    setLoading(true)
    try {
      await api.post(`/books/${book.id}/track_open/`).catch(() => {})
      const res = await api.get(`/books/${book.id}/`, { params: { lang } })
      setSelectedBook(objectFrom(res.data))
      loadBooks(activeGenre)
      loadStats()
    } catch (err) {
      setError(extractErrorMessage(err, t('bookOpenFailed')))
    } finally {
      setLoading(false)
    }
  }

  const downloadBook = async (bookId) => {
    try {
      await downloadBookFile(bookId)
      loadBooks(activeGenre)
      loadStats()
    } catch (err) {
      setError(await readBlobError(err, t('downloadFailed')))
    }
  }

  const updateFavoriteState = (bookId, favoriteData) => {
    setBooks((prev) => prev.map((item) => (
      item.id === bookId
        ? { ...item, is_favorite: favoriteData.is_favorite, favorite_count: favoriteData.favorite_count }
        : item
    )))
    setSelectedBook((prev) => (
      prev?.id === bookId
        ? { ...prev, is_favorite: favoriteData.is_favorite, favorite_count: favoriteData.favorite_count }
        : prev
    ))
  }

  const toggleFavorite = async (book) => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }
    try {
      const res = await api.post(`/books/${book.id}/favorite/`)
      updateFavoriteState(book.id, res.data)
      loadStats()
    } catch (err) {
      setError(extractErrorMessage(err, t('favoriteUpdateFailed')))
    }
  }

  const retry = () => {
    setError('')
    loadGenres()
    loadBooks(activeGenre)
    loadStats()
  }

  return (
    <>
      <Hero />

      {error && (
        <div className="container">
          <ErrorBanner message={error} onRetry={retry} onDismiss={() => setError('')} />
        </div>
      )}

      <GenreGrid genres={genres} activeGenre={activeGenre} onChange={setActiveGenre} />

      <BookGridSection
        books={books}
        loading={loading}
        onOpen={openBook}
        onFavorite={toggleFavorite}
      />
      <InteractiveServices />
      <StatsSection stats={stats} />
      <BookModal
        book={selectedBook}
        onClose={() => setSelectedBook(null)}
        onDownload={downloadBook}
        onFavorite={toggleFavorite}
      />
    </>
  )
}
