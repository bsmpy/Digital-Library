import { useCallback, useEffect, useState } from 'react'
import { FaBook, FaDownload, FaHeart, FaPenFancy, FaUserGraduate, FaUsers } from 'react-icons/fa'
import api, { extractErrorMessage } from '../api'
import AdminLayout from '../components/AdminLayout'
import { useAdminLang } from '../i18n.jsx'

export default function DashboardPage() {
  const { t } = useAdminLang()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/stats/')
      setStats(res.data)
      setError('')
    } catch (err) {
      // The old version silently showed "Loading..." forever on any failure.
      setError(extractErrorMessage(err, t('loadFailed')))
      setStats(null)
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => { load() }, [load])

  if (loading) return <AdminLayout><div className="panel-card">{t('loading')}</div></AdminLayout>

  if (!stats) {
    return (
      <AdminLayout>
        <div className="panel-card">
          <p className="error-text">{error || t('loadFailed')}</p>
          <div className="action-btns"><button type="button" className="primary-btn" onClick={load}>{t('retry')}</button></div>
        </div>
      </AdminLayout>
    )
  }

  const cards = [
    { label: t('booksCount'), value: stats.books, icon: <FaBook /> },
    { label: t('hemisUsersCount'), value: stats.hemis_users, icon: <FaUserGraduate /> },
    { label: t('usersCount'), value: stats.users, icon: <FaUsers /> },
    { label: t('authorsCount'), value: stats.authors, icon: <FaPenFancy /> },
    { label: t('downloadsCount'), value: stats.downloads, icon: <FaDownload /> },
    { label: t('favoritesCount'), value: stats.favorites, icon: <FaHeart /> },
  ]

  return (
    <AdminLayout>
      <div className="admin-page-head"><div><h1>{t('dashboard')}</h1><p>{t('adminPanel')}</p></div></div>
      {error && <p className="error-text">{error}</p>}

      <div className="admin-stat-grid">
        {cards.map((card) => (
          <div className="panel-card stat-card" key={card.label}>
            <span>{card.icon}</span>
            <strong>{Number(card.value || 0).toLocaleString()}</strong>
            <small>{card.label}</small>
          </div>
        ))}
      </div>

      <div className="panel-card">
        <h2>{t('lastBooks')}</h2>
        <div className="simple-list">
          {(stats.last_books || []).map((book) => (
            <div key={book.id} className="simple-row last-book-row">
              <span className="last-book-title">{book.title || book.title_uz}</span>
              <span className="last-book-author">{book.author || '—'}</span>
              <span className="last-book-metric" title={t('booksCount')}>👁 {book.open_count || 0}</span>
              <span className="last-book-metric" title={t('downloadsCount')}>⬇ {book.download_count || 0}</span>
            </div>
          ))}
          {!stats.last_books?.length && <div className="empty-text">{t('noData')}</div>}
        </div>
      </div>
    </AdminLayout>
  )
}
