import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FaChevronDown, FaEye, FaEyeSlash, FaSearch, FaUniversity, FaUserGraduate } from 'react-icons/fa'
import api, { extractErrorMessage } from '../api'
import { useAuth } from '../context/AuthContext'

function UniversitySelect({ universities, loading, value, onChange, placeholder, searchPlaceholder, emptyText }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const boxRef = useRef(null)

  const selected = useMemo(
    () => universities.find((u) => String(u.code) === String(value)) || null,
    [universities, value],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return universities
    return universities.filter((u) =>
      `${u.name} ${u.code}`.toLowerCase().includes(q),
    )
  }, [universities, query])

  useEffect(() => {
    const onDocClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  return (
    <div className="univ-select" ref={boxRef}>
      <button
        type="button"
        className={`univ-select-trigger${open ? ' open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        disabled={loading}
      >
        <FaUniversity className="univ-select-lead" />
        <span className={selected ? 'univ-select-value' : 'univ-select-placeholder'}>
          {loading ? '…' : selected ? `${selected.code} — ${selected.name}` : placeholder}
        </span>
        <FaChevronDown className="univ-select-caret" />
      </button>

      {open && (
        <div className="univ-select-menu">
          <div className="univ-select-search">
            <FaSearch />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              autoFocus
            />
          </div>
          <ul className="univ-select-options" role="listbox">
            {filtered.length === 0 && <li className="univ-select-empty">{emptyText}</li>}
            {filtered.map((u) => (
              <li key={u.code}>
                <button
                  type="button"
                  className={String(u.code) === String(value) ? 'active' : ''}
                  onClick={() => {
                    onChange(String(u.code))
                    setOpen(false)
                    setQuery('')
                  }}
                >
                  <span className="univ-option-code">{u.code}</span>
                  <span className="univ-option-name">{u.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default function LoginPage() {
  const { t } = useTranslation()
  const { loginWithHemisStudent } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Never bounce the user back to /login after a successful sign-in.
  const requestedFrom = location.state?.from
  const returnTo = requestedFrom && !String(requestedFrom).startsWith('/login') ? requestedFrom : '/'

  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ university: '', login: '', password: '' })

  const [universities, setUniversities] = useState([])
  const [universitiesLoading, setUniversitiesLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setUniversitiesLoading(true)
    api
      .get('/auth/hemis/universities/')
      .then((res) => {
        if (!cancelled) setUniversities(Array.isArray(res.data) ? res.data : [])
      })
      .catch(() => {
        if (!cancelled) setUniversities([])
      })
      .finally(() => {
        if (!cancelled) setUniversitiesLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleInput = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const submitHemis = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.university) {
      setError(t('hemisSelectUniversity'))
      return
    }
    setLoading(true)
    try {
      await loginWithHemisStudent(form.university, form.login, form.password)
      navigate(returnTo, { replace: true })
    } catch (error) {
      setError(extractErrorMessage(error, t('hemisLoginFailed')))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-space auth-page auth-page-modern auth-page-clean">
      <div className="auth-panel auth-panel-clean">
        <div className="auth-card auth-card-wide auth-card-clean">
          <form onSubmit={submitHemis} className="auth-form-grid" autoComplete="on">
            <div className="auth-icon-title">
              <span><FaUserGraduate /></span>
              <h2>{t('hemisStudent')}</h2>
              <p className="auth-description">{t('hemisStudentDescription')}</p>
            </div>

            <label htmlFor="hemis-university">{t('hemisUniversity')}</label>
            <UniversitySelect
              universities={universities}
              loading={universitiesLoading}
              value={form.university}
              onChange={(code) => setForm((prev) => ({ ...prev, university: code }))}
              placeholder={t('hemisUniversityPlaceholder')}
              searchPlaceholder={t('hemisUniversitySearch')}
              emptyText={t('hemisUniversityEmpty')}
            />

            <label htmlFor="hemis-login">{t('hemisLogin')}</label>
            <input
              id="hemis-login"
              name="login"
              placeholder={t('hemisStudentLoginPlaceholder')}
              value={form.login}
              onChange={handleInput}
              autoComplete="username"
              inputMode="numeric"
              required
            />

            <label htmlFor="hemis-password">{t('password')}</label>
            <div className="password-field stable-password-field">
              <input
                id="hemis-password"
                name="password"
                aria-label={t('password')}
                placeholder={t('enterPassword')}
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={handleInput}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={t('showPassword')}
                tabIndex={-1}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>

            {error && <p className="form-error">{error}</p>}

            <button className="primary-btn auth-main-btn" type="submit" disabled={loading}>
              <FaUserGraduate /> {loading ? t('loading') : t('hemisStudentLogin')}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
