import { useEffect, useState } from 'react'
import { FaEdit, FaPlus, FaTrash, FaUserShield } from 'react-icons/fa'
import api, { extractErrorMessage } from '../api'
import AdminLayout from '../components/AdminLayout'
import Pagination from '../components/Pagination'
import SearchField from '../components/SearchField'
import { useAdminAuth } from '../context/AdminAuthContext'
import { useAdminLang } from '../i18n.jsx'
import { unpackPaginated } from '../utils/pagination'

const initialForm = { username: '', email: '', first_name: '', last_name: '', middle_name: '', birth_date: '', role: 'ADMIN', password: '', is_active: true, avatar: null }

export default function StaffUsersPage() {
  const { user } = useAdminAuth()
  const { t } = useAdminLang()
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(initialForm)
  const [editingId, setEditingId] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(12)
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const roleOptions = user?.role === 'DEVELOPER' ? ['KUTUBXONACHI', 'ADMIN', 'SUPER_ADMIN', 'DEVELOPER'] : ['KUTUBXONACHI', 'ADMIN']

  const loadUsers = async (requestedPage = page, requestedPageSize = pageSize, searchTerm = search) => {
    setLoading(true)
    setError('')
    try {
      const params = { page: requestedPage, page_size: requestedPageSize }
      if (searchTerm.trim()) params.search = searchTerm.trim()
      const res = await api.get('/auth/staff-users/', { params })
      const pagination = unpackPaginated(res.data, requestedPageSize)
      setUsers(pagination.items)
      setTotalItems(pagination.count)
      setTotalPages(pagination.totalPages)
    }
    catch (err) { setError(extractErrorMessage(err)) }
    finally { setLoading(false) }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => loadUsers(page, pageSize, search), 300)
    return () => window.clearTimeout(timer)
  }, [page, pageSize, search])

  const openCreate = () => { setEditingId(null); setForm({ ...initialForm, role: roleOptions[0] || 'ADMIN' }); setModalOpen(true) }
  const openEdit = (staff) => {
    setEditingId(staff.id)
    setForm({ username: staff.username || '', email: staff.email || '', first_name: staff.first_name || '', last_name: staff.last_name || '', middle_name: staff.middle_name || '', birth_date: staff.birth_date || '', role: staff.role || 'ADMIN', password: '', is_active: staff.is_active ?? true, avatar: null })
    setModalOpen(true)
  }

  const buildPayload = () => {
    const data = new FormData()
    Object.entries(form).forEach(([key, value]) => {
      if (key === 'password' && editingId && !value) return
      if (key === 'avatar' && !(value instanceof File)) return
      if (value !== null && value !== undefined) data.append(key, value)
    })
    return data
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const payload = buildPayload()
      const config = { headers: { 'Content-Type': 'multipart/form-data' } }
      if (editingId) await api.patch(`/auth/staff-users/${editingId}/`, payload, config)
      else await api.post('/auth/staff-users/', payload, config)
      const wasEditing = Boolean(editingId)
      setForm(initialForm)
      setEditingId(null)
      setModalOpen(false)
      if (!wasEditing && page !== 1) setPage(1)
      else await loadUsers(page, pageSize, search)
    } catch (err) { setError(extractErrorMessage(err)) }
    finally { setLoading(false) }
  }

  const remove = async (id) => {
    if (!confirm(t('confirmDelete'))) return
    setLoading(true)
    try {
      await api.delete(`/auth/staff-users/${id}/`)
      const targetPage = users.length === 1 && page > 1 ? page - 1 : page
      if (targetPage !== page) setPage(targetPage)
      else await loadUsers(targetPage, pageSize, search)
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

  const label = (staff) => staff.display_name || staff.full_name || staff.username || staff.email

  return (
    <AdminLayout>
      <div className="admin-page-head">
        <div><h1>{t('staffUsers')}</h1><p>{t('passwordSecurity')}</p></div>
        <button type="button" className="primary-btn" onClick={openCreate}><FaPlus /> {t('addUser')}</button>
      </div>
      {error && <p className="error-text">{error}</p>}
      <SearchField value={search} onChange={changeSearch} placeholder={t('searchUsers')} helpText={t('searchUsersHint')} />
      {loading && <div className="empty-text">{t('loading')}</div>}

      <div className="staff-user-grid refined-book-grid">
        {users.map((staff) => (
          <article className="admin-book-card user-card-like-book" key={staff.id}>
            <div className="user-card-top">
              {staff.avatar_url ? <img className="user-card-avatar" src={staff.avatar_url} alt="" /> : <div className="user-card-avatar fallback"><FaUserShield /></div>}
            </div>
            <div className="admin-book-body refined-book-body">
              <h3>{label(staff)}</h3>
              <p className="book-author-line">@{staff.username || '—'}</p>
              <div className="genre-plain-text">{staff.email || '—'}</div>
              <div className="book-description-preview">{t(`role_${staff.role}`)} · {staff.is_active ? t('active') : t('inactive')}</div>
              <div className="icon-actions-row horizontal-only">
                <button type="button" className="icon-only-btn warning-btn" title={t('edit')} onClick={() => openEdit(staff)}><FaEdit /></button>
                {staff.id !== user?.id && <button type="button" className="icon-only-btn danger-icon-btn" title={t('delete')} onClick={() => remove(staff.id)}><FaTrash /></button>}
              </div>
              <div className="audit-lines-box">
                <small>{t('addedByLogin')}: <b>{staff.created_by_name || t('unknown')}</b></small>
                <small>{t('updatedByLogin')}: <b>{staff.updated_by_name || t('unknown')}</b></small>
              </div>
            </div>
          </article>
        ))}
        {!users.length && !loading && <div className="empty-text">{t('noData')}</div>}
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
          <form className="admin-modal form-grid" onSubmit={submit}>
            <div className="modal-head"><h2>{editingId ? t('edit') : t('addUser')}</h2><button type="button" className="ghost-btn" onClick={() => setModalOpen(false)}>{t('close')}</button></div>
            <div className="two-col-grid">
              <label>{t('userLogin')}<input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required /></label>
              <label>{t('emailOptional')}<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
            </div>
            <div className="three-col-grid">
              <label>{t('firstName')}<input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} required /></label>
              <label>{t('lastName')}<input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} required /></label>
              <label>{t('middleName')}<input value={form.middle_name} onChange={(e) => setForm({ ...form, middle_name: e.target.value })} /></label>
            </div>
            <div className="three-col-grid">
              <label>{t('birthDate')}<input type="date" value={form.birth_date || ''} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} /></label>
              <label>{t('role')}<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{roleOptions.map((role) => <option key={role} value={role}>{t(`role_${role}`)}</option>)}</select></label>
              <label>{t('avatar')}<input type="file" accept="image/*" onChange={(e) => setForm({ ...form, avatar: e.target.files?.[0] || null })} /></label>
            </div>
            <label>{editingId ? t('newPassword') : t('password')}<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required={!editingId} />{editingId && <small>{t('leaveEmptyPassword')}</small>}</label>
            <label className="checkbox-row"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /><span>{t('active')}</span></label>
            <div className="action-btns modal-actions"><button className="primary-btn" disabled={loading}>{loading ? t('saving') : t('save')}</button><button type="button" className="ghost-btn" onClick={() => setModalOpen(false)}>{t('cancel')}</button></div>
          </form>
        </div>
      )}
    </AdminLayout>
  )
}
