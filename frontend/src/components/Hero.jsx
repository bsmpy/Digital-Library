import { useState } from 'react'
import { FaSearch } from 'react-icons/fa'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

export default function Hero() {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const submit = (event) => {
    event?.preventDefault()
    const term = query.trim()
    // An empty term used to produce "/catalog?search=" — go to the plain catalog.
    navigate(term ? `/catalog?search=${encodeURIComponent(term)}` : '/catalog')
  }

  return (
    <section className="hero-section">
      <div className="container hero-content">
        <h2>{t('heroTitle')}</h2>
        <p>{t('heroText')}</p>
        <form className="hero-search" onSubmit={submit} role="search">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            aria-label={t('search')}
          />
          <button type="submit"><FaSearch /> {t('search')}</button>
        </form>
      </div>
    </section>
  )
}
