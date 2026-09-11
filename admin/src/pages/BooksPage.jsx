import { useEffect, useMemo, useState } from 'react'
import { FaBookOpen, FaDownload, FaEdit, FaEye, FaHeart, FaPlus, FaTrash } from 'react-icons/fa'
import api, { extractErrorMessage } from '../api'
import AdminLayout from '../components/AdminLayout'
import Pagination from '../components/Pagination'
import SearchField from '../components/SearchField'
import { useAdminLang } from '../i18n.jsx'
import { listFrom, unpackPaginated } from '../utils/pagination'

const BOOK_LANGUAGES = ['Uzbek', 'Russian', 'English', 'Kazakh', 'Azerbaijani', 'Turkish']
const DESCRIPTION_BY_PERMISSION = {
  true: { uz: 'Axborot-resurslar markazida mavjud', ru: 'Доступно в информационно-ресурсном центре', en: 'Available at the Information Resource Center' },
  false: { uz: 'Kitobning to‘liq matni bilan tanishish istagida bo‘lsangiz, Axborot-resurs markaziga tashrif buyurishingiz mumkin.', ru: 'Если вы хотите ознакомиться с полным текстом книги, вы можете посетить Информационно-ресурсный центр.', en: 'If you would like to read the full text of the book, you may visit the Information Resource Center.' },
}
const initialForm = () => ({ genre: '', title_uz: '', title_ru: '', title_en: '', author: '', teacher_permission: false, description_uz: DESCRIPTION_BY_PERMISSION.false.uz, description_ru: DESCRIPTION_BY_PERMISSION.false.ru, description_en: DESCRIPTION_BY_PERMISSION.false.en, published_year: new Date().getFullYear(), pages_count: 6, language: 'Uzbek', rating: 4.5, cover: null, preview_pdf: null, open_links_enabled: false, open_link_1: '', open_link_2: '', open_link_3: '' })

export default function BooksPage() {
  const { lang, t } = useAdminLang()
  const [books, setBooks] = useState([])
  const [genres, setGenres] = useState([])
  const [genreStats, setGenreStats] = useState({ total: 0, withoutGenre: 0, genres: [] })
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(initialForm())
  const [editingId, setEditingId] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(12)
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const previewDescriptions = useMemo(() => DESCRIPTION_BY_PERMISSION[String(form.teacher_permission)], [form.teacher_permission])

  const loadBooks = async (requestedPage = page, requestedPageSize = pageSize, searchTerm = search) => {
    setLoading(true)
    setError('')
    try {
      const params = { page: requestedPage, page_size: requestedPageSize }
      if (searchTerm.trim()) params.search = searchTerm.trim()
      const res = await api.get('/books/', { params })
      const pagination = unpackPaginated(res.data, requestedPageSize)
      setBooks(pagination.items)
      setTotalItems(pagination.count)
      setTotalPages(pagination.totalPages)
    } catch (err) { setError(extractErrorMessage(err)) }
    finally { setLoading(false) }
  }

  const loadGenres = async () => {
    try {
      const res = await api.get('/genres/', { params: { page_size: 500 } })
      setGenres(listFrom(res.data))
    } catch (err) { setError(extractErrorMessage(err)) }
  }

  const loadGenreStats = async () => {
    try {
      const res = await api.get('/books/genre-stats/')
      setGenreStats({ total: res.data?.total || 0, withoutGenre: res.data?.without_genre || 0, genres: res.data?.genres || [] })
    } catch (err) { setError(extractErrorMessage(err)) }
  }

  useEffect(() => {
    loadGenres()
    loadGenreStats()
  }, [])
  useEffect(() => {
    const timer = window.setTimeout(() => loadBooks(page, pageSize, search), 300)
    return () => window.clearTimeout(timer)
  }, [page, pageSize, search])
  useEffect(() => {
    const d = DESCRIPTION_BY_PERMISSION[String(form.teacher_permission)]
    setForm((prev) => ({ ...prev, description_uz: d.uz, description_ru: d.ru, description_en: d.en, ...(prev.open_links_enabled ? {} : { open_link_1: '', open_link_2: '', open_link_3: '' }) }))
  }, [form.teacher_permission, form.open_links_enabled])

  const handle = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const file = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.files?.[0] || null }))

  const openCreate = () => { setEditingId(null); setForm(initialForm()); setModalOpen(true) }
  const openEdit = (book) => {
    setEditingId(book.id)
    setForm({ genre: book.genre?.id || book.genre || '', title_uz: book.title_uz || '', title_ru: book.title_ru || '', title_en: book.title_en || '', author: book.author || '', teacher_permission: Boolean(book.teacher_permission), description_uz: book.description_uz || DESCRIPTION_BY_PERMISSION.false.uz, description_ru: book.description_ru || DESCRIPTION_BY_PERMISSION.false.ru, description_en: book.description_en || DESCRIPTION_BY_PERMISSION.false.en, published_year: book.published_year || new Date().getFullYear(), pages_count: book.pages_count || 6, language: book.language || 'Uzbek', rating: Number(book.rating || 4.5), cover: null, preview_pdf: null, open_links_enabled: Boolean(book.open_links_enabled), open_link_1: book.open_link_1 || '', open_link_2: book.open_link_2 || '', open_link_3: book.open_link_3 || '' })
    setModalOpen(true)
  }

  const buildFormData = () => {
    const data = new FormData()
    ;['genre', 'title_uz', 'title_ru', 'title_en', 'author', 'teacher_permission', 'description_uz', 'description_ru', 'description_en', 'published_year', 'pages_count', 'language', 'rating', 'open_links_enabled', 'open_link_1', 'open_link_2', 'open_link_3'].forEach((key) => data.append(key, form[key] ?? ''))
    if (form.cover instanceof File) data.append('cover', form.cover)
    if (form.preview_pdf instanceof File) data.append('preview_pdf', form.preview_pdf)
    return data
  }

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const data = buildFormData()
      const config = { headers: { 'Content-Type': 'multipart/form-data' } }
      if (editingId) await api.patch(`/books/${editingId}/`, data, config)
      else await api.post('/books/', data, config)
      const wasEditing = Boolean(editingId)
      setModalOpen(false)
      setForm(initialForm())
      setEditingId(null)
      if (!wasEditing && page !== 1) setPage(1)
      else await loadBooks(page, pageSize, search)
      await loadGenreStats()
    } catch (err) { setError(extractErrorMessage(err)) }
    finally { setLoading(false) }
  }

  const remove = async (id) => {
    if (!confirm(t('confirmDelete'))) return
    setLoading(true)
    try {
      await api.delete(`/books/${id}/`)
      const targetPage = books.length === 1 && page > 1 ? page - 1 : page
      if (targetPage !== page) setPage(targetPage)
      else await loadBooks(targetPage, pageSize, search)
      await loadGenreStats()
    }
    catch (err) { setError(extractErrorMessage(err)) }
    finally { setLoading(false) }
  }

  const changePageSize = (size) => {
    setPageSize(size)
    setPage(1)
  }

  const changeSearch = (value) => {
    setSearch(value)
    setPage(1)
  }

  const genreName = (genre) => genre?.[`name_${lang}`] || genre?.name || genre?.name_uz || '—'


  return (
    <AdminLayout>
      <div className="admin-page-head align-start-head">
        <div><h1>{t('books')}</h1><p>{t('bookCardOrderNote')}</p></div>
        <button type="button" className="primary-btn" onClick={openCreate}><FaPlus /> {t('addBook')}</button>
      </div>
      {error && <p className="error-text">{error}</p>}

      <section className="panel-card genre-stats-panel">
        <div className="genre-stats-head">
          <h2>{t('genreStatistics')}</h2>
          <span className="genre-total-badge">{t('totalBooks')}: {genreStats.total}</span>
        </div>
        <div className="genre-count-grid">
          {genreStats.genres.map((genre) => (
            <div className="genre-count-card" key={genre.id}>
              <span>{genreName(genre)}</span>
              <strong>{genre.books_count || 0}</strong>
            </div>
          ))}
          {genreStats.withoutGenre > 0 && (
            <div className="genre-count-card">
              <span>{t('withoutGenre')}</span>
              <strong>{genreStats.withoutGenre}</strong>
            </div>
          )}
          {!genreStats.genres.length && !genreStats.withoutGenre && <div className="empty-text">{t('noData')}</div>}
        </div>
      </section>

      <SearchField value={search} onChange={changeSearch} placeholder={t('searchBooks')} helpText={t('searchBooksHint')} />
      {loading && <div className="empty-text">{t('loading')}</div>}

      <div className="admin-book-grid refined-book-grid">
        {books.map((book) => (
          <article className="admin-book-card refined-book-card" key={book.id}>
            <div className="admin-book-cover">
              {book.cover_url ? <img src={book.cover_url} alt={book.title || book.title_uz} /> : <FaBookOpen />}
              <span className="admin-book-rating">★ {book.rating}</span>
            </div>
            <div className="admin-book-body refined-book-body">
              <h3>{book.title || book.title_uz}</h3>
              <p className="book-author-line">{book.author || '—'}</p>
              <div className="genre-plain-text">{genreName(book.genre)}</div>
              <div className="book-description-preview">{book.description || book.description_uz || '—'}</div>
              <div className="audit-lines-box audit-above-stats">
                <small>{t('addedByLogin')}: <b>{book.created_by_name || t('unknown')}</b></small>
                <small>{t('updatedByLogin')}: <b>{book.updated_by_name || t('unknown')}</b></small>
              </div>
              <div className="admin-book-stats">
                <span><FaEye /> {book.open_count || 0}</span>
                <span><FaDownload /> {book.download_count || 0}</span>
                <span><FaHeart /> {book.favorite_count || 0}</span>
              </div>
              <div className="icon-actions-row horizontal-only card-bottom-actions">
                <button type="button" className="icon-only-btn warning-btn" title={t('edit')} onClick={() => openEdit(book)}><FaEdit /></button>
                <button type="button" className="icon-only-btn danger-icon-btn" title={t('delete')} onClick={() => remove(book.id)}><FaTrash /></button>
              </div>
            </div>
          </article>
        ))}
        {!books.length && !loading && <div className="empty-text">{t('noData')}</div>}
      </div>

      <Pagination
        page={page}
        pageSize={pageSize}
        totalItems={totalItems}
        totalPages={totalPages}
        onPageChange={setPage}
        onPageSizeChange={changePageSize}
        pageSizeOptions={[12, 24, 48]}
        loading={loading}
      />

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <form className="admin-modal form-grid book-modal" onSubmit={submit}>
            <div className="modal-head"><h2>{editingId ? t('edit') : t('addBook')}</h2><button type="button" className="ghost-btn" onClick={() => setModalOpen(false)}>{t('close')}</button></div>
            <label>{t('genre')}<select value={form.genre} onChange={handle('genre')} required><option value="">{t('selectGenre')}</option>{genres.map((g) => <option key={g.id} value={g.id}>{genreName(g)}</option>)}</select></label>
            <div className="three-col-grid">
              <label>{t('nameUz')}<input value={form.title_uz} onChange={handle('title_uz')} required /></label>
              <label>{t('nameRu')}<input value={form.title_ru} onChange={handle('title_ru')} required /></label>
              <label>{t('nameEn')}<input value={form.title_en} onChange={handle('title_en')} required /></label>
            </div>
            <label>{t('author')}<input value={form.author} onChange={handle('author')} required /></label>
            <label className="checkbox-row"><input type="checkbox" checked={form.teacher_permission} onChange={handle('teacher_permission')} /><span>{t('permission')}</span></label>
            <div className="three-col-grid">
              <label>{t('publishedYear')}<input type="number" min="1000" max="9999" value={form.published_year} onChange={handle('published_year')} required /></label>
              <label>{t('bookLanguage')}<select value={form.language} onChange={handle('language')}>{BOOK_LANGUAGES.map((x) => <option key={x}>{x}</option>)}</select></label>
              <label>{t('pagesCount')}<input type="number" min="1" value={form.pages_count} onChange={handle('pages_count')} required /></label>
            </div>
            <label>{t('rating')}<input type="number" min="0" max="5" step="0.1" value={form.rating} onChange={handle('rating')} required /></label>
            <div className="open-links-box open-links-under-rating">
              <label className="checkbox-row"><input type="checkbox" checked={form.open_links_enabled} onChange={handle('open_links_enabled')} /><span>{t('openLinks')}</span></label>
              {form.open_links_enabled && [1, 2, 3].map((index) => <label key={index}>{t('openLink')} {index}<input value={form[`open_link_${index}`]} onChange={handle(`open_link_${index}`)} placeholder={`https://.../${index}`} /></label>)}
            </div>
            <div className="two-col-grid">
              <label>{t('cover')}<input type="file" accept="image/*" onChange={file('cover')} /></label>
              <label>{t('pdf')}<input type="file" accept="application/pdf" onChange={file('preview_pdf')} required={!editingId} />{editingId && <small>{t('leaveEmptyPdf')}</small>}</label>
            </div>
            <div className="three-col-grid">
              <div className="lang-block"><h3>UZ</h3><textarea value={previewDescriptions.uz} readOnly rows="4" /></div>
              <div className="lang-block"><h3>RU</h3><textarea value={previewDescriptions.ru} readOnly rows="4" /></div>
              <div className="lang-block"><h3>EN</h3><textarea value={previewDescriptions.en} readOnly rows="4" /></div>
            </div>
            <div className="action-btns modal-actions"><button className="primary-btn" disabled={loading}>{loading ? t('saving') : t('save')}</button><button type="button" className="ghost-btn" onClick={() => setModalOpen(false)}>{t('cancel')}</button></div>
          </form>
        </div>
      )}
    </AdminLayout>
  )
}
