import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { FaBars, FaSignOutAlt, FaTimes, FaUser, FaUserCircle } from 'react-icons/fa'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from './LanguageSwitcher'
import { useAuth } from '../context/AuthContext'

function initials(user) {
  const first = (user?.first_name || '').trim().charAt(0)
  const last = (user?.last_name || '').trim().charAt(0)
  return `${last}${first}`.toUpperCase() || 'U'
}

function ProfileLink({ user, onClick }) {
  const [avatarFailed, setAvatarFailed] = useState(false)
  const label = user?.display_name || user?.full_name || user?.email

  return (
    <Link className="profile-chip" to="/profile" onClick={onClick} title={label}>
      {user?.avatar_url && !avatarFailed ? (
        <img src={user.avatar_url} alt="" onError={() => setAvatarFailed(true)} />
      ) : initials(user) === 'U' ? (
        <FaUserCircle />
      ) : (
        <span>{initials(user)}</span>
      )}
      <b>{label}</b>
    </Link>
  )
}

export default function Header() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const { user, logout } = useAuth()
  const location = useLocation()

  useEffect(() => {
    document.body.classList.toggle('menu-opened', open)
    return () => document.body.classList.remove('menu-opened')
  }, [open])

  // The drawer used to stay open after tapping a link on a phone.
  useEffect(() => { setOpen(false) }, [location.pathname])

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  const closeMenu = () => setOpen(false)

  const navLinks = (
    <>
      <NavLink to="/" end onClick={closeMenu}>{t('home')}</NavLink>
      <NavLink to="/catalog" onClick={closeMenu}>{t('catalog')}</NavLink>
      {user && <NavLink to="/favorites" onClick={closeMenu}>{t('favorites')}</NavLink>}
      <NavLink to="/contact" onClick={closeMenu}>{t('contact')}</NavLink>
    </>
  )

  return (
    <header className="site-header">
      <div className="container header-row">
        <Link to="/" className="brand" onClick={closeMenu}>
          <div className="brand-icon">
            <img src="/favicon.png" alt="" className="brand-logo" />
          </div>
          <div>
            <h1>{t('brand')}</h1>
            <p>{t('brandSub')}</p>
          </div>
        </Link>

        <nav className="desktop-nav">{navLinks}</nav>

        <div className="header-actions desktop-actions">
          <LanguageSwitcher />
          {user ? (
            <>
              <ProfileLink user={user} />
              <button className="icon-logout" type="button" onClick={logout} title={t('logout')} aria-label={t('logout')}>
                <FaSignOutAlt />
              </button>
            </>
          ) : (
            <Link className="primary-btn" to="/login">
              <FaUser /> {t('login')}
            </Link>
          )}
        </div>

        <button
          className="menu-toggle"
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t('menu')}
          aria-expanded={open}
        >
          <FaBars />
        </button>
      </div>

      {open && (
        <div className="mobile-menu-backdrop" onClick={closeMenu}>
          <aside className="mobile-menu" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-menu-brand">
              <Link to="/" className="brand" onClick={closeMenu}>
                <div className="brand-icon">
                  <img src="/favicon.png" alt="" className="brand-logo" />
                </div>
                <div>
                  <h1>{t('brand')}</h1>
                  <p>{t('brandSub')}</p>
                </div>
              </Link>
              <button className="mobile-close" type="button" onClick={closeMenu} aria-label={t('close')}>
                <FaTimes />
              </button>
            </div>

            <nav className="mobile-menu-inner">{navLinks}</nav>

            <div className="mobile-menu-actions">
              <LanguageSwitcher />
              {user ? (
                <>
                  <ProfileLink user={user} onClick={closeMenu} />
                  <button
                    className="primary-btn"
                    type="button"
                    onClick={() => {
                      logout()
                      closeMenu()
                    }}
                  >
                    <FaSignOutAlt /> {t('logout')}
                  </button>
                </>
              ) : (
                <Link className="primary-btn" to="/login" onClick={closeMenu}>
                  <FaUser /> {t('login')}
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}
    </header>
  )
}
