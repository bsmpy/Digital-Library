import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FaBookReader, FaIdCard, FaSave, FaSignOutAlt, FaUserCircle } from 'react-icons/fa'
import api, { extractErrorMessage } from '../api'
import { useAuth } from '../context/AuthContext'

function ProfileAvatar({ src, alt }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => { setFailed(false) }, [src])
  if (!src || failed) return <FaUserCircle />
  return <img src={src} alt={alt} onError={() => setFailed(true)} />
}

function valueOrDash(value) {
  return value || '—'
}

function InfoItem({ label, value }) {
  return (
    <div className="profile-info-item">
      <span>{label}</span>
      <b>{valueOrDash(value)}</b>
    </div>
  )
}

function InfoSection({ icon, title, items }) {
  const visibleItems = items.filter((item) => item.always || item.value)
  if (!visibleItems.length) return null
  return (
    <div className="profile-info-section">
      <div className="profile-section-title compact">
        {icon}
        <h3>{title}</h3>
      </div>
      <div className="profile-info-grid">
        {visibleItems.map((item) => (
          <InfoItem key={item.label} label={item.label} value={item.value} />
        ))}
      </div>
    </div>
  )
}

export default function ProfilePage() {
  const { t } = useTranslation()
  const { user, setUser, logout, loading: authLoading } = useAuth()
  const [form, setForm] = useState({ first_name: '', last_name: '', middle_name: '', birth_date: '', avatar: null })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const isHemisUser = Boolean(user?.auth_provider?.startsWith('hemis'))
  const isStudent = user?.hemis_role === 'STUDENT'

  useEffect(() => {
    if (user) {
      setForm({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        middle_name: user.middle_name || '',
        birth_date: user.birth_date || '',
        avatar: null,
      })
    }
  }, [user])

  const profileSections = useMemo(() => {
    const personal = [
      { label: t('lastName'), value: user?.last_name, always: true },
      { label: t('firstName'), value: user?.first_name, always: true },
      { label: t('middleName'), value: user?.middle_name },
      { label: t('birthDate'), value: user?.birth_date },
      { label: t('gender'), value: user?.gender },
      { label: t('hemisId'), value: user?.student_id_number },
      { label: t('hemisUniversity'), value: user?.university_name, always: isStudent },
    ]

    const student = [
      { label: t('faculty'), value: user?.faculty_name, always: isStudent },
      { label: t('direction'), value: user?.specialty_name, always: isStudent },
      { label: t('group'), value: user?.group_name, always: isStudent },
      { label: t('educationForm'), value: user?.education_form_name },
      { label: t('educationLang'), value: user?.education_lang_name },
      { label: t('level'), value: user?.level_name },
      { label: t('semester'), value: user?.semester_name },
      { label: t('status'), value: user?.student_status_name },
    ]

    return { personal, student }
  }, [isStudent, t, user])

  if (!authLoading && !user) return <Navigate to="/login" replace state={{ from: '/profile' }} />

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const data = new FormData()
      if (!isHemisUser) {
        data.append('first_name', form.first_name)
        data.append('last_name', form.last_name)
        data.append('middle_name', form.middle_name)
        if (form.birth_date) data.append('birth_date', form.birth_date)
      }
      if (form.avatar instanceof File) data.append('avatar', form.avatar)
      const res = await api.patch('/auth/profile/', data, { headers: { 'Content-Type': 'multipart/form-data' } })
      setUser(res.data)
      setMessage(t('profileSaved'))
    } catch (err) {
      setError(extractErrorMessage(err, t('profileSaveFailed')))
    } finally {
      setSaving(false)
    }
  }

  const profileName = user?.display_name || user?.full_name || user?.email || t('profileTitle')
  const roleLabel = isHemisUser ? t('hemisStudent') : t('userRole')

  return (
    <div className="page-space profile-page">
      <div className="container profile-layout profile-layout-wide">
        <aside className="profile-card profile-summary">
          <div className="profile-avatar-big no-avatar-bg">
            <ProfileAvatar src={user?.avatar_url} alt={profileName} />
          </div>
          <h2>{profileName}</h2>
          <p>{user?.email}</p>
          <span className="profile-role">{roleLabel}</span>
          {isHemisUser && <span className="profile-provider-badge">{t('hemisLogin')}</span>}
          <button className="secondary-btn" onClick={logout}><FaSignOutAlt /> {t('logout')}</button>
        </aside>

        <section className="profile-card profile-details-card">
          <div className="profile-headline profile-headline-card">
            <div>
              <h1>{t('profileTitle')}</h1>
              <p>{isHemisUser ? t('hemisProfileText') : t('profileText')}</p>
            </div>
            <span>{roleLabel}</span>
          </div>

          <InfoSection icon={<FaIdCard />} title={t('profilePersonalInfo')} items={profileSections.personal} />
          {isStudent && <InfoSection icon={<FaBookReader />} title={t('profileEducationInfo')} items={profileSections.student} />}

          <form className="profile-form profile-avatar-form" onSubmit={submit}>
            <div className="profile-section-title">
              <FaIdCard />
              <div>
                <h3>{t('profileImageTitle')}</h3>
                <p>{isHemisUser ? t('hemisImageText') : t('profileImageText')}</p>
              </div>
            </div>

            {error && <p className="form-error">{error}</p>}
            {message && <p className="form-success">{message}</p>}

            {!isHemisUser && (
              <>
                <div className="form-two-col">
                  <label>
                    {t('lastName')}
                    <input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} required />
                  </label>
                  <label>
                    {t('firstName')}
                    <input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} required />
                  </label>
                </div>

                <div className="form-two-col">
                  <label>
                    {t('middleName')}
                    <input value={form.middle_name} onChange={(e) => setForm({ ...form, middle_name: e.target.value })} />
                  </label>
                  <label>
                    {t('birthDate')}
                    <input type="date" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} />
                  </label>
                </div>
              </>
            )}

            <label>
              {t('avatar')}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null
                  if (file && file.size > 5 * 1024 * 1024) {
                    setError(t('avatarTooLarge'))
                    e.target.value = ''
                    return
                  }
                  setError('')
                  setForm({ ...form, avatar: file })
                }}
              />
            </label>

            <button className="primary-btn" type="submit" disabled={saving}><FaSave /> {saving ? t('saving') : t('save')}</button>
          </form>
        </section>
      </div>
    </div>
  )
}
