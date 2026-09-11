import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import api from '../api'
import { useCmsPage } from './CmsPage'

export default function ContactPage() {
  const { t, i18n } = useTranslation()
  const cms = useCmsPage('contact')
  const [info, setInfo] = useState(null)

  useEffect(() => {
    let mounted = true
    api.get('/contact-info/', { params: { lang: i18n.language } })
      .then((res) => { if (mounted) setInfo(res.data) })
      .catch(() => { if (mounted) setInfo(null) })
    return () => { mounted = false }
  }, [i18n.language])

  const contacts = useMemo(() => {
    const email = info?.email || 'bsmhub.py@gmail.com'
    const gmail = info?.gmail || 'bsmhub.py@gmail.com'
    const discord = (info?.discord || 'bsmpy').replace(/^@/, '')
    const phone = info?.phone || '+998 (94) 765-08-08'
    const telegram = info?.telegram || 'https://t.me/bsmpy'

    return [
      {
        key: 'email',
        icon: '✉️',
        title: t('email'),
        value: email,
        href: `mailto:${email}`,
        action: t('writeEmail'),
      },
      {
        key: 'gmail',
        icon: '📧',
        title: 'Gmail',
        value: gmail,
        href: `mailto:${gmail}`,
        action: t('writeEmail'),
      },
      {
        key: 'discord',
        icon: '🎮',
        title: 'Discord',
        // Only the username is shown — no external link.
        value: discord,
        action: t('discordUsername'),
      },
      {
        key: 'telegram',
        icon: '✈️',
        title: 'Telegram',
        // The admin panel stores a full URL; show a readable handle either way.
        value: telegram.replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '@'),
        href: telegram,
        action: t('openTelegram'),
        external: true,
      },
      {
        key: 'address',
        icon: '📍',
        title: t('address'),
        value: info?.address || t('addressFallback'),
        action: info?.working_hours || t('workTimeValue'),
      },
      {
        key: 'phone',
        icon: '☎️',
        title: t('phone'),
        value: phone,
        href: `tel:${phone.replace(/[^+\d]/g, '')}`,
        action: t('callNow'),
      },
    ]
  }, [info, t])

  return (
    <div className="page-space contact-page">
      <div className="container narrow-card contact-wrapper">
        <div className="contact-head">
          <h2 className="section-title">{cms.title}</h2>
          <p>{cms.description}</p>
          {cms.content && <div className="cms-content contact-cms-text">{cms.content}</div>}
        </div>

        <div className="contact-grid">
          {contacts.map((item) => {
            // A card without a link must not render as an <a href="#">, which
            // used to jump to the top of the page on every click.
            const Wrapper = item.href ? 'a' : 'div'
            const linkProps = item.href
              ? {
                  href: item.href,
                  ...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
                }
              : {}

            return (
              <Wrapper key={item.key} className={`contact-card contact-${item.key}`} {...linkProps}>
                <div className="contact-icon">{item.icon}</div>
                <div className="contact-content">
                  <strong>{item.title}</strong>
                  <span>{item.value}</span>
                  <div className="contact-action">{item.action}{item.href && <b>›</b>}</div>
                </div>
              </Wrapper>
            )
          })}
        </div>
      </div>
    </div>
  )
}
