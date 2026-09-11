import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api, { extractErrorMessage } from '../api'
import AdminLayout from '../components/AdminLayout'
import { useAdminLang } from '../i18n.jsx'

const pageKeys = ['contact', 'faq', 'terms', 'privacy', 'support']
const emptyPage = (key = 'contact') => ({
  key,
  title_uz: '', title_ru: '', title_en: '',
  description_uz: '', description_ru: '', description_en: '',
  content_uz: '', content_ru: '', content_en: '',
  is_active: true,
})
const emptyContact = { email: '', phone: '', address_uz: '', address_ru: '', address_en: '', working_hours_uz: '', working_hours_ru: '', working_hours_en: '', gmail: '', discord: '', github: '', telegram: '', instagram: '', facebook: '', youtube: '' }
const listFrom = (data) => Array.isArray(data) ? data : data?.results || data?.data || []

export default function PagesPage() {
  const { pageKey: routeKey = 'contact' } = useParams()
  const pageKey = pageKeys.includes(routeKey) ? routeKey : 'contact'
  const { t } = useAdminLang()
  const [pages, setPages] = useState([])
  const [form, setForm] = useState(emptyPage(pageKey))
  const [contact, setContact] = useState(emptyContact)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [pagesRes, contactRes] = await Promise.all([api.get('/pages/?page_size=50'), api.get('/contact-info/')])
      const loadedPages = listFrom(pagesRes.data)
      setPages(loadedPages)
      const selected = loadedPages.find((item) => item.key === pageKey) || emptyPage(pageKey)
      setForm(selected)
      setContact({ ...emptyContact, ...(contactRes.data || {}) })
    } catch (err) { setError(extractErrorMessage(err)) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [pageKey])
  useEffect(() => { const selected = pages.find((item) => item.key === pageKey) || emptyPage(pageKey); setForm(selected) }, [pageKey, pages])

  const handlePage = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const handleContact = (field) => (e) => setContact((prev) => ({ ...prev, [field]: e.target.value }))

  const saveAll = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')
    try {
      const payload = { ...form, key: pageKey }
      let pageRes
      if (form.id) pageRes = await api.patch(`/pages/${pageKey}/`, payload)
      else pageRes = await api.post('/pages/', payload)
      setPages((prev) => [...prev.filter((p) => p.key !== pageKey), pageRes.data].sort((a, b) => a.key.localeCompare(b.key)))
      setForm(pageRes.data)

      if (pageKey === 'contact') {
        const contactRes = await api.post('/contact-info/', contact)
        setContact({ ...emptyContact, ...contactRes.data })
      }

      setMessage(t('saved'))
    } catch (err) { setError(extractErrorMessage(err)) }
    finally { setLoading(false) }
  }

  return (
    <AdminLayout>
      <div className="admin-page-head"><div><h1>{t(pageKey)}</h1><p>{t('contactUnifiedNote')}</p></div></div>
      {error && <p className="error-text">{error}</p>}
      {message && <p className="success-text">{message}</p>}

      <form className="panel-card form-grid full-width-editor" onSubmit={saveAll}>
        <h2>{pageKey === 'contact' ? t('pageAndContacts') : t('pageContent')}</h2>
        <label className="checkbox-row"><input type="checkbox" checked={form.is_active} onChange={handlePage('is_active')} /><span>{t('active')}</span></label>

        {['uz', 'ru', 'en'].map((lang) => (
          <div className="lang-block" key={lang}>
            <h3>{lang.toUpperCase()}</h3>
            <label>{t('title')}<input value={form[`title_${lang}`] || ''} onChange={handlePage(`title_${lang}`)} required /></label>
            <label>{t('description')}<textarea value={form[`description_${lang}`] || ''} onChange={handlePage(`description_${lang}`)} rows="3" /></label>
            <label>{t('content')}<textarea value={form[`content_${lang}`] || ''} onChange={handlePage(`content_${lang}`)} rows="8" /></label>
          </div>
        ))}

        {pageKey === 'contact' && (
          <>
            <div className="section-divider"><h3>{t('contactInfo')}</h3></div>
            <div className="two-col-grid">
              <label>{t('email')}<input type="email" value={contact.email || ''} onChange={handleContact('email')} /></label>
              <label>{t('phone')}<input value={contact.phone || ''} onChange={handleContact('phone')} /></label>
            </div>
            {['uz', 'ru', 'en'].map((lang) => (
              <div className="lang-block compact" key={`contact-${lang}`}>
                <h3>{lang.toUpperCase()}</h3>
                <label>{t('address')}<textarea value={contact[`address_${lang}`] || ''} onChange={handleContact(`address_${lang}`)} rows="3" /></label>
                <label>{t('workingHours')}<input value={contact[`working_hours_${lang}`] || ''} onChange={handleContact(`working_hours_${lang}`)} /></label>
              </div>
            ))}
            <div className="two-col-grid">
              <label>{t('gmail')}<input value={contact.gmail || ''} onChange={handleContact('gmail')} placeholder="name@gmail.com" /></label>
              <label>{t('discord')}<input value={contact.discord || ''} onChange={handleContact('discord')} placeholder="username" /></label>
            </div>
            <div className="two-col-grid">
              <label>{t('github')}<input value={contact.github || ''} onChange={handleContact('github')} placeholder="https://github.com/..." /></label>
            </div>
            <div className="two-col-grid">
              <label>{t('telegram')}<input value={contact.telegram || ''} onChange={handleContact('telegram')} placeholder="https://t.me/..." /></label>
              <label>{t('instagram')}<input value={contact.instagram || ''} onChange={handleContact('instagram')} /></label>
            </div>
            <div className="two-col-grid">
              <label>{t('facebook')}<input value={contact.facebook || ''} onChange={handleContact('facebook')} /></label>
              <label>{t('youtube')}<input value={contact.youtube || ''} onChange={handleContact('youtube')} /></label>
            </div>
          </>
        )}

        <div className="action-btns modal-actions"><button className="primary-btn" disabled={loading}>{loading ? t('saving') : t('save')}</button></div>
      </form>
    </AdminLayout>
  )
}
