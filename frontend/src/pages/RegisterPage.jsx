import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { extractErrorMessage } from '../api'

export default function RegisterPage() {
  const { t } = useTranslation()
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    middle_name: '',
    birth_date: '',
    email: '',
    password: '',
    password_confirm: '',
    avatar: null
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register(form)
      navigate('/')
    } catch (error) {
      setError(extractErrorMessage(error, 'Registration failed.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-space auth-page">
      <form className="auth-card" onSubmit={submit}>
        <h2>{t('register')}</h2>
        <input placeholder={t('firstName')} value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} required />
        <input placeholder={t('lastName')} value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} required />
        <input placeholder={t('middleName')} value={form.middle_name} onChange={(e) => setForm({ ...form, middle_name: e.target.value })} required />
        <input type="date" placeholder={t('birthDate')} value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} required />
        <input type="email" placeholder={t('email')} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <input type="password" placeholder={t('password')} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <input type="password" placeholder={t('confirmPassword')} value={form.password_confirm} onChange={(e) => setForm({ ...form, password_confirm: e.target.value })} required />
        <label className="file-label">{t('avatar')}
          <input type="file" accept="image/*" onChange={(e) => setForm({ ...form, avatar: e.target.files?.[0] || null })} />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button className="primary-btn" type="submit" disabled={loading}>{loading ? `${t('register')}...` : t('register')}</button>
        <p>{t('haveAccount')} <Link to="/login">{t('login')}</Link></p>
      </form>
    </div>
  )
}
