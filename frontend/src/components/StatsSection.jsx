import { useTranslation } from 'react-i18next'

export default function StatsSection({ stats = {} }) {
  const { t } = useTranslation()

  const cards = [
    { label: t('books'), value: stats.books },
    { label: t('hemisUsers'), value: stats.hemis_users ?? stats.users },
    { label: t('authors'), value: stats.authors },
    { label: t('downloads'), value: stats.downloads },
  ]

  return (
    <section className="stats-section">
      <div className="container stats-grid">
        {cards.map((item) => {
          const value = Number(item.value || 0)
          return (
            <div key={item.label}>
              {/* "0+" reads as a bug; only non-empty counters get the plus sign. */}
              <div className="stats-value">{value.toLocaleString()}{value > 0 ? '+' : ''}</div>
              <div className="stats-label">{item.label}</div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
