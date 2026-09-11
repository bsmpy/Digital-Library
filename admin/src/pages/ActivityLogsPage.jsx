import { useEffect, useState } from 'react'
import api, { extractErrorMessage } from '../api'
import AdminLayout from '../components/AdminLayout'
import Pagination from '../components/Pagination'
import SearchField from '../components/SearchField'
import { useAdminLang } from '../i18n.jsx'
import { unpackPaginated } from '../utils/pagination'

export default function ActivityLogsPage() {
  const { t } = useAdminLang()
  const [logs, setLogs] = useState([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const load = async (requestedPage = page, requestedPageSize = pageSize, searchTerm = search) => {
    setLoading(true)
    setError('')
    try {
      const params = { page: requestedPage, page_size: requestedPageSize }
      if (searchTerm.trim()) params.search = searchTerm.trim()
      const res = await api.get('/admin/activity-logs/', { params })
      const pagination = unpackPaginated(res.data, requestedPageSize)
      setLogs(pagination.items)
      setTotalItems(pagination.count)
      setTotalPages(pagination.totalPages)
    } catch (err) { setError(extractErrorMessage(err)) }
    finally { setLoading(false) }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => load(page, pageSize, search), 300)
    return () => window.clearTimeout(timer)
  }, [page, pageSize, search])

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
      <div className="admin-page-head">
        <div><h1>{t('activityLogs')}</h1><p>{t('createdBy')} / {t('updatedBy')}</p></div>
      </div>
      {error && <p className="error-text">{error}</p>}
      <SearchField value={search} onChange={changeSearch} placeholder={t('searchLogs')} helpText={t('searchLogsHint')} />
      <div className="panel-card">
        {loading && <div className="empty-text">{t('loading')}</div>}
        <div className="activity-list">
          {logs.map((log) => (
            <div className="activity-row" key={log.id}>
              <span className={`activity-action action-${log.action?.toLowerCase()}`}>{log.action}</span>
              <div>
                <strong>{log.object_label || log.object_type}</strong>
                <small>{log.object_type} #{log.object_id || '—'} · {log.actor_name || log.actor_email || t('unknown')} · {new Date(log.created_at).toLocaleString()}</small>
              </div>
            </div>
          ))}
          {!logs.length && !loading && <div className="empty-text">{t('noData')}</div>}
        </div>
        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={totalItems}
          totalPages={totalPages}
          onPageChange={setPage}
          onPageSizeChange={changePageSize}
          pageSizeOptions={[20, 50, 100]}
          loading={loading}
        />
      </div>
    </AdminLayout>
  )
}
