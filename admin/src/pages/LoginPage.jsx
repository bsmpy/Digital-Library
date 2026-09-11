import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FaLock } from 'react-icons/fa'
import { useAdminAuth } from '../context/AdminAuthContext'
import { useAdminLang } from '../i18n.jsx'
import { extractErrorMessage, getAdminHomePath } from '../api'

export default function LoginPage() {
  const { login } = useAdminAuth()
  const { lang, setLang, t } = useAdminLang()
  const navigate = useNavigate()
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await login(form.identifier, form.password)
      navigate(getAdminHomePath(user.role), { replace: true })
    } catch (err) {
      setError(extractErrorMessage(err, t('adminOnly')))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="admin-login-screen">
      <form className="admin-login-card" onSubmit={submit}>
        <div className="login-lock"><FaLock /></div>
        <h1>{t('loginTitle')}</h1>
        <select className="login-lang" value={lang} onChange={(e) => setLang(e.target.value)}>
          <option value="uz">UZ</option>
          <option value="ru">RU</option>
          <option value="en">EN</option>
        </select>
        <label>{t('loginOrEmail')}<input type="text" value={form.identifier} onChange={(e) => setForm({ ...form, identifier: e.target.value })} required /></label>
        <small>{t('loginHint')}</small>
        <label>{t('password')}<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></label>
        {error && <p className="error-text">{error}</p>}
        <button className="primary-btn" type="submit" disabled={loading}>{loading ? t('loading') : t('login')}</button>
      </form>
    </div>
  )
}
