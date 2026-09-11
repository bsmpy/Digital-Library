import { useEffect, useState } from 'react'
import api, { extractErrorMessage } from '../api'
import AdminLayout from '../components/AdminLayout'
import Pagination from '../components/Pagination'
import SearchField from '../components/SearchField'
import { useAdminLang } from '../i18n.jsx'
import { unpackPaginated } from '../utils/pagination'

const initialForm = { name_uz: '', name_ru: '', name_en: '', slug: '', icon: 'book' }
const slugify = (value) => String(value || '').trim().toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-')

export default function GenresPage() {
  const { lang, t } = useAdminLang()
  const [genres, setGenres] = useState([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(initialForm)
  const [editingId, setEditingId] = useState(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const loadGenres = async (requestedPage = page, requestedPageSize = pageSize, searchTerm = search) => {
    setLoading(true)
    setError('')
    try {
      const params = { page: requestedPage, page_size: requestedPageSize }
      if (searchTerm.trim()) params.search = searchTerm.trim()
      const res = await api.get('/genres/', { params })
      const pagination = unpackPaginated(res.data, requestedPageSize)
      setGenres(pagination.items)
      setTotalItems(pagination.count)
      setTotalPages(pagination.totalPages)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally { setLoading(false) }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => loadGenres(page, pageSize, search), 300)
    return () => window.clearTimeout(timer)
  }, [page, pageSize, search])

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const payload = { ...form, slug: form.slug || slugify(form.name_en || form.name_uz) }
      if (editingId) await api.patch(`/genres/${editingId}/`, payload)
      else await api.post('/genres/', payload)
      setForm(initialForm)
      setEditingId(null)
      if (!editingId && page !== 1) setPage(1)
      else await loadGenres(page, pageSize, search)
    } catch (err) { setError(extractErrorMessage(err)) }
    finally { setLoading(false) }
  }

  const edit = (genre) => {
    setEditingId(genre.id)
    setForm({ name_uz: genre.name_uz || '', name_ru: genre.name_ru || '', name_en: genre.name_en || '', slug: genre.slug || '', icon: genre.icon || 'book' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const remove = async (id) => {
    if (!confirm(t('confirmDelete'))) return
    setLoading(true)
    try {
      await api.delete(`/genres/${id}/`)
      const targetPage = genres.length === 1 && page > 1 ? page - 1 : page
      if (targetPage !== page) setPage(targetPage)
      else await loadGenres(targetPage, pageSize, search)
    } catch (err) { setError(extractErrorMessage(err)) }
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

  return (
    <AdminLayout>
      <div className="admin-page-head"><h1>{t('genres')}</h1><p>{t('genreForm')}</p></div>
      {error && <p className="error-text">{error}</p>}
      <SearchField value={search} onChange={changeSearch} placeholder={t('searchGenres')} helpText={t('searchGenresHint')} />
      <div className="admin-two-col">
        <form className="panel-card form-grid" onSubmit={submit}>
          <h2>{editingId ? t('edit') : t('create')}</h2>
          <label>{t('nameUz')}<input value={form.name_uz} onChange={(e) => setForm({ ...form, name_uz: e.target.value })} required /></label>
          <label>{t('nameRu')}<input value={form.name_ru} onChange={(e) => setForm({ ...form, name_ru: e.target.value })} required /></label>
          <label>{t('nameEn')}<input value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} required /></label>
          <label>{t('slug')}<input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto" /></label>
          <label>{t('icon')}<input value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} /></label>
          <div className="action-btns"><button className="primary-btn" disabled={loading}>{loading ? t('saving') : t('save')}</button>{editingId && <button className="ghost-btn" type="button" onClick={() => { setEditingId(null); setForm(initialForm) }}>{t('cancel')}</button>}</div>
        </form>
        <div className="panel-card"><h2>{t('genreList')} ({totalItems})</h2><div className="simple-list">
          {genres.map((genre) => <div className="simple-row action-row" key={genre.id}><div><strong>{genre[`name_${lang}`] || genre.name_uz}</strong><small>{genre.slug} · {genre.icon}</small><span className="genre-books-count">{t('booksCount')}: {genre.books_count || 0}</span></div><div className="action-btns"><button onClick={() => edit(genre)}>{t('edit')}</button><button className="danger-btn small" onClick={() => remove(genre.id)}>{t('delete')}</button></div></div>)}
          {!genres.length && !loading && <div className="empty-text">{t('noData')}</div>}
        </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={totalItems}
            totalPages={totalPages}
            onPageChange={setPage}
            onPageSizeChange={changePageSize}
            pageSizeOptions={[10, 20, 50]}
            loading={loading}
          />
        </div>
      </div>
    </AdminLayout>
  )
}
