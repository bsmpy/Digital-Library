import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  FaBars, FaBook, FaChartPie, FaClipboardList, FaEnvelope, FaExternalLinkAlt, FaLayerGroup,
  FaLifeRing, FaQuestionCircle, FaShieldAlt, FaSignOutAlt, FaTimes, FaUserShield, FaUsersCog,
} from 'react-icons/fa'
import { useAdminAuth } from '../context/AdminAuthContext'
import { useAdminLang } from '../i18n.jsx'
import { assetUrl } from '../config'

function userName(user) {
  return user?.display_name || user?.full_name || user?.email || ''
}
function hasRole(user, roles) {
  return user && roles.includes(user.role)
}

function buildMenu(user, t) {
  const menu = []
  if (hasRole(user, ['ADMIN', 'SUPER_ADMIN', 'DEVELOPER'])) {
    menu.push({ to: '/dashboard', label: t('dashboard'), icon: <FaChartPie /> })
  }
  if (hasRole(user, ['KUTUBXONACHI', 'ADMIN', 'SUPER_ADMIN', 'DEVELOPER'])) {
    menu.push(
      { to: '/books', label: t('books'), icon: <FaBook /> },
      { to: '/genres', label: t('genres'), icon: <FaLayerGroup /> },
    )
  }
  if (hasRole(user, ['ADMIN', 'SUPER_ADMIN', 'DEVELOPER'])) {
    menu.push(
      { to: '/pages/contact', label: t('contact'), icon: <FaEnvelope /> },
      { to: '/pages/faq', label: t('faq'), icon: <FaQuestionCircle /> },
      { to: '/pages/terms', label: t('terms'), icon: <FaClipboardList /> },
      { to: '/pages/privacy', label: t('privacy'), icon: <FaShieldAlt /> },
      { to: '/pages/support', label: t('support'), icon: <FaLifeRing /> },
    )
  }
  if (hasRole(user, ['SUPER_ADMIN', 'DEVELOPER'])) {
    menu.push({ to: '/staff-users', label: t('staffUsers'), icon: <FaUsersCog /> })
  }
  if (hasRole(user, ['DEVELOPER'])) {
    menu.push({ to: '/activity-logs', label: t('activityLogs'), icon: <FaUserShield /> })
  }
  return menu
}

export default function AdminLayout({ children }) {
  const { user, logout } = useAdminAuth()
  const { lang, setLang, t } = useAdminLang()
  const navigate = useNavigate()
  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [avatarFailed, setAvatarFailed] = useState(false)

  // On a phone the sidebar is a drawer; close it after every navigation.
  useEffect(() => { setDrawerOpen(false) }, [location.pathname])
  useEffect(() => {
    if (!drawerOpen) return undefined
    const onKeyDown = (event) => { if (event.key === 'Escape') setDrawerOpen(false) }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen])

  const menu = buildMenu(user, t)
  const home = user?.role === 'KUTUBXONACHI' ? '/books' : '/dashboard'

  return (
    <div className={`admin-shell ${drawerOpen ? 'drawer-open' : ''}`}>
      <header className="admin-topbar">
        <button
          type="button"
          className="admin-burger"
          onClick={() => setDrawerOpen((prev) => !prev)}
          aria-label={drawerOpen ? t('closeMenu') : t('openMenu')}
          aria-expanded={drawerOpen}
        >
          {drawerOpen ? <FaTimes /> : <FaBars />}
        </button>
        <span>{t('adminPanel')}</span>
      </header>

      {drawerOpen && <div className="admin-drawer-backdrop" onClick={() => setDrawerOpen(false)} />}

      <aside className="admin-sidebar">
        <Link to={home} className="admin-brand">
          <img src={assetUrl('favicon.png')} alt="" />
          <span>{t('adminPanel')}</span>
        </Link>

        <div className="admin-profile-mini">
          {user?.avatar_url && !avatarFailed
            ? <img className="admin-avatar-img" src={user.avatar_url} alt="" onError={() => setAvatarFailed(true)} />
            : <div className="admin-avatar">{userName(user).charAt(0).toUpperCase() || 'A'}</div>}
          <div>
            <strong>{userName(user)}</strong>
            <small>{t('role')}: {t(`role_${user?.role}`)}</small>
          </div>
        </div>

        <nav>
          {menu.map((item) => (
            <NavLink key={item.to} to={item.to} className="admin-nav-link">
              {item.icon}<span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <a className="admin-site-link" href="/" target="_blank" rel="noopener noreferrer">
            <FaExternalLinkAlt /> {t('backToSite')}
          </a>
          <label className="admin-lang-select">
            {t('language')}
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="uz">UZ</option>
              <option value="ru">RU</option>
              <option value="en">EN</option>
            </select>
          </label>
          <button className="danger-btn" type="button" onClick={() => { logout(); navigate('/login', { replace: true }) }}>
            <FaSignOutAlt /> {t('logout')}
          </button>
        </div>
      </aside>

      <main className="admin-content">{children}</main>
    </div>
  )
}
