import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import api from '../api'
import { objectFrom } from '../utils/normalize'

const fallbackKeys = {
  contact: ['contactTitle', 'contactText'],
  faq: ['faqTitle', 'faqText'],
  terms: ['termsTitle', 'termsText'],
  privacy: ['privacyTitle', 'privacyText'],
  support: ['supportTitle', 'supportText'],
}

export function useCmsPage(key) {
  const { t, i18n } = useTranslation()
  const [page, setPage] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    api.get(`/pages/${key}/`, { params: { lang: i18n.language } })
      .then((res) => { if (mounted) setPage(objectFrom(res.data)) })
      .catch(() => { if (mounted) setPage(null) })
      .finally(() => { if (mounted) setLoading(false) })
    return () => { mounted = false }
  }, [key, i18n.language])

  return useMemo(() => {
    const [titleKey, textKey] = fallbackKeys[key] || []
    return {
      loading,
      title: page?.title || (titleKey ? t(titleKey) : ''),
      description: page?.description || (textKey ? t(textKey) : ''),
      content: page?.content || '',
      raw: page,
    }
  }, [loading, page, key, t])
}

/**
 * Static fallback blocks, shown when the page has no CMS content yet. Without
 * them /faq, /terms and /privacy rendered as an empty card.
 */
function defaultSections(pageKey, t) {
  if (pageKey === 'faq') {
    return [1, 2, 3, 4, 5].map((index) => ({
      title: t(`faqQuestion${index}`),
      text: t(`faqAnswer${index}`),
    }))
  }
  if (pageKey === 'terms' || pageKey === 'privacy') {
    return [1, 2, 3, 4].map((index) => ({
      title: t(`${pageKey}Item${index}Title`),
      text: t(`${pageKey}Item${index}Text`),
    }))
  }
  return []
}

export default function CmsPage({ pageKey, icon = 'ℹ️' }) {
  const { t } = useTranslation()
  const cms = useCmsPage(pageKey)
  const sections = defaultSections(pageKey, t)

  return (
    <div className="page-space info-page">
      <div className="container narrow-card info-wrapper cms-wrapper">
        <div className="info-head">
          <div className="info-page-icon">{icon}</div>
          <h2 className="section-title">{cms.title}</h2>
          <p>{cms.description}</p>
        </div>

        {cms.loading ? (
          <div className="empty-state">{t('loading')}</div>
        ) : cms.content ? (
          <div className="cms-content">{cms.content}</div>
        ) : sections.length ? (
          <div className="info-grid">
            {sections.map((item) => (
              <div className="info-card" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}
