import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import api, { downloadBookFile, extractErrorMessage, readBlobError } from '../api'
import { listFrom, objectFrom, pageFrom } from '../utils/normalize'
import GenreGrid from '../components/GenreGrid'
import BookCard from '../components/BookCard'
import BookCardSkeleton from '../components/BookCardSkeleton'
import BookModal from '../components/BookModal'
import Pagination from '../components/Pagination'
import ErrorBanner from '../components/ErrorBanner'
import { useAuth } from '../context/AuthContext'

const PAGE_SIZE = 20
const ORDERINGS = ['newest', 'oldest', 'popular', 'rating', 'name']

export default function CatalogPage() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  // The URL is the single source of truth for the filters, so a shared link and
  // the browser Back button both restore exactly the same catalog view.
  const page = Math.max(1, Number(searchParams.get('page') || 1))
  const genre = searchParams.get('genre') || 'all'
  const ordering = ORDERINGS.includes(searchParams.get('ordering')) ? searchParams.get('ordering') : 'newest'
  const search = searchParams.get('search') || ''

  const [searchInput, setSearchInput] = useState(search)
  const [genres, setGenres] = useState([])
  const [booksData, setBooksData] = useState({ results: [], count: 0, totalPages: 1 })
  const [selectedBook, setSelectedBook] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const lang = i18n.language

  // Typing never touches the URL, so `search` only changes on a real submit or
  // an outside navigation (Hero search, Back button) — always safe to sync.
  useEffect(() => { setSearchInput(search) }, [search])

  const updateParams = useCallback((patch) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      Object.entries(patch).forEach(([key, value]) => {
        if (value === '' || value === null || value === undefined) next.delete(key)
        else next.set(key, String(value))
      })
      return next
    }, { replace: true })
  }, [setSearchParams])

  useEffect(() => {
    let cancelled = false
    api.get('/genres/', { params: { lang, page_size: 100 } })
      .then((res) => { if (!cancelled) setGenres(listFrom(res.data)) })
      .catch((err) => { if (!cancelled) setError(extractErrorMessage(err, t('genresLoadFailed'))) })
    return () => { cancelled = true }
  }, [lang, t])

  const fetchBooks = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/books/', {
        params: { lang, page, genre, ordering, search: search || undefined, page_size: PAGE_SIZE },
      })
      setBooksData(pageFrom(res.data, PAGE_SIZE))
      setError('')
    } catch (err) {
      setError(extractErrorMessage(err, t('booksLoadFailed')))
      setBooksData({ results: [], count: 0, totalPages: 1 })
    } finally {
      setLoading(false)
    }
  }, [lang, page, genre, ordering, search, t])

  useEffect(() => { fetchBooks() }, [fetchBooks])

  // A page number left over from a wider result set would show an empty grid.
  useEffect(() => {
    if (!loading && page > booksData.totalPages) updateParams({ page: 1 })
  }, [loading, page, booksData.totalPages, updateParams])

  const openBook = async (book) => {
    try {
      await api.post(`/books/${book.id}/track_open/`).catch(() => {})
      const res = await api.get(`/books/${book.id}/`, { params: { lang } })
      setSelectedBook(objectFrom(res.data))
      fetchBooks()
    } catch (err) {
      setError(extractErrorMessage(err, t('bookOpenFailed')))
    }
  }

  const downloadBook = async (bookId) => {
    try {
      await downloadBookFile(bookId)
      fetchBooks()
    } catch (err) {
      setError(await readBlobError(err, t('downloadFailed')))
    }
  }

  const toggleFavorite = async (book) => {
    if (!user) {
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } })
      return
    }
    try {
      const res = await api.post(`/books/${book.id}/favorite/`)
      const { is_favorite, favorite_count } = res.data
      setBooksData((prev) => ({
        ...prev,
        results: prev.results.map((item) => (item.id === book.id ? { ...item, is_favorite, favorite_count } : item)),
      }))
      setSelectedBook((prev) => (prev?.id === book.id ? { ...prev, is_favorite, favorite_count } : prev))
    } catch (err) {
      setError(extractErrorMessage(err, t('favoriteUpdateFailed')))
    }
  }

  const submitSearch = (value) => {
    updateParams({ search: value.trim(), page: 1 })
  }

  return (
    <div className="catalog-page page-space">
      <GenreGrid
        genres={genres}
        activeGenre={genre}
        onChange={(value) => updateParams({ genre: value === 'all' ? '' : value, page: 1 })}
      />

      <div className="container catalog-search-container">
        <div className="catalog-topbar">
          <div className="catalog-controls">
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') submitSearch(e.currentTarget.value) }}
              onBlur={(e) => { if (e.target.value.trim() !== search) submitSearch(e.target.value) }}
              placeholder={t('searchPlaceholder')}
              aria-label={t('search')}
            />

            <select
              value={ordering}
              onChange={(e) => updateParams({ ordering: e.target.value, page: 1 })}
              aria-label={t('rating')}
            >
              <option value="newest">{t('newest')}</option>
              <option value="oldest">{t('oldest')}</option>
              <option value="popular">{t('popular')}</option>
              <option value="rating">{t('rating')}</option>
              <option value="name">{t('name')}</option>
            </select>
          </div>
        </div>
      </div>

      <div className="container">
        {error && <ErrorBanner message={error} onRetry={fetchBooks} onDismiss={() => setError('')} />}

        {loading ? (
          <div className="books-grid books-grid-catalog">
            {Array.from({ length: 8 }).map((_, index) => <BookCardSkeleton key={index} />)}
          </div>
        ) : booksData.results.length ? (
          <>
            <div className="books-grid books-grid-catalog">
              {booksData.results.map((book) => (
                <BookCard key={book.id} book={book} onOpen={openBook} onFavorite={toggleFavorite} />
              ))}
            </div>
            <Pagination
              page={page}
              count={booksData.totalPages}
              disabled={loading}
              onChange={(value) => {
                updateParams({ page: value })
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            />
          </>
        ) : (
          <div className="empty-box">{t('nothingFound')}</div>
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
