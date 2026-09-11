import { useEffect, useState } from 'react'
import { FaDiscord, FaEnvelope, FaGithub, FaMapMarkerAlt, FaPhoneAlt, FaTelegramPlane } from 'react-icons/fa'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import api from '../api'

const DEFAULTS = {
  email: 'bsmhub.py@gmail.com',
  phone: '+998 (94) 765-08-08',
  telegram: 'https://t.me/bsmpy',
  github: 'https://github.com/bsmpy',
  discord: 'bsmpy',
  address: '',
}

export default function Footer() {
  const { t } = useTranslation()
  const [info, setInfo] = useState(DEFAULTS)

  // Contact details are editable in the admin panel; fall back to the defaults.
  useEffect(() => {
    let cancelled = false
    api.get('/contact-info/')
      .then((res) => {
        if (cancelled) return
        const d = res.data || {}
        setInfo({
          email: d.email || DEFAULTS.email,
          phone: d.phone || DEFAULTS.phone,
          telegram: d.telegram || DEFAULTS.telegram,
          github: d.github || DEFAULTS.github,
          discord: (d.discord || DEFAULTS.discord).replace(/^@/, ''),
          address: d.address || DEFAULTS.address,
        })
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  const contactItems = [
    { key: 'telegram', icon: <FaTelegramPlane />, text: info.telegram.replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '@'), href: info.telegram, external: true },
    { key: 'email', icon: <FaEnvelope />, text: info.email, href: `mailto:${info.email}` },
    { key: 'phone', icon: <FaPhoneAlt />, text: info.phone, href: `tel:${info.phone.replace(/[^+\d]/g, '')}` },
    { key: 'github', icon: <FaGithub />, text: info.github.replace(/^https?:\/\/(www\.)?github\.com\//i, '@'), href: info.github, external: true },
    { key: 'discord', icon: <FaDiscord />, text: info.discord },
    { key: 'address', icon: <FaMapMarkerAlt />, text: info.address || t('addressFallback') },
  ]

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <div className="footer-brand">
            <img src="/favicon.png" alt="" className="footer-logo" />
            <h3>{t('brand')}</h3>
          </div>
          <p>{t('footerText')}</p>
        </div>
        <div>
          <h4>{t('links')}</h4>
          <ul>
            <li><Link to="/">{t('home')}</Link></li>
            <li><Link to="/catalog">{t('catalog')}</Link></li>
            <li><Link to="/contact">{t('contact')}</Link></li>
          </ul>
        </div>
        <div>
          <h4>{t('help')}</h4>
          <ul>
            <li><Link to="/faq">{t('faq')}</Link></li>
            <li><Link to="/terms">{t('terms')}</Link></li>
            <li><Link to="/privacy">{t('privacy')}</Link></li>
            <li><Link to="/support">{t('support')}</Link></li>
          </ul>
        </div>
        <div>
          <h4>{t('contact')}</h4>
          <ul className="footer-contact">
            {contactItems.map(({ key, icon, text, href, external }) => {
              if (!text) return null
              const content = <><span className="footer-contact-icon">{icon}</span><span>{text}</span></>
              return (
                <li key={key}>
                  {href ? (
                    <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{content}</a>
                  ) : (
                    <span className="footer-contact-static">{content}</span>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
      <div className="container footer-bottom">© {new Date().getFullYear()} {t('reversprotect')}</div>
    </footer>
  )
}
