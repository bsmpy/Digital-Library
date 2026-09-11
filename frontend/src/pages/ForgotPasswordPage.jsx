import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import api, { extractErrorMessage } from '../api'

export default function ForgotPasswordPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const sendCode = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)
    try {
      const res = await api.post('/auth/forgot-password/', { email })
      setStep(2)
      setMessage(res.data.detail)
    } catch (error) {
      setError(extractErrorMessage(error, 'Failed to send verification code.'))
    } finally {
      setLoading(false)
    }
  }

  const savePassword = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)
    try {
      const res = await api.post('/auth/reset-password/', {
        email,
        code,
        password,
        password_confirm: confirm
      })
      setMessage(res.data.detail)
      setTimeout(() => navigate('/login'), 1200)
    } catch (error) {
      setError(extractErrorMessage(error, 'Failed to change password.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-space auth-page">
      <form className="auth-card" onSubmit={step === 1 ? sendCode : savePassword}>
        <h2>{t('forgotPassword')}</h2>
        <input type="email" placeholder={t('email')} value={email} onChange={(e) => setEmail(e.target.value)} required />
        {step === 2 && (
          <>
            <input placeholder={t('verificationCode')} value={code} onChange={(e) => setCode(e.target.value)} required />
            <input type="password" placeholder={t('newPassword')} value={password} onChange={(e) => setPassword(e.target.value)} required />
            <input type="password" placeholder={t('confirmPassword')} value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          </>
        )}
        {error && <p className="form-error">{error}</p>}
        {message && <p className="form-success">{message}</p>}
        <button className="primary-btn" type="submit" disabled={loading}>
          {loading ? '...' : (step === 1 ? t('sendCode') : t('savePassword'))}
        </button>
        <p>{t('haveAccount')} <Link to="/login">{t('login')}</Link></p>
      </form>
    </div>
  )
}
