import { useTranslation } from 'react-i18next'
import { SUPPORTED_LANGUAGES } from '../i18n'

export default function LanguageSwitcher() {
  const { i18n } = useTranslation()
  // i18n reports "uz-UZ" style tags too, so compare only the base language.
  const active = (i18n.resolvedLanguage || i18n.language || 'uz').slice(0, 2)

  return (
    <div className="lang-switcher" role="group" aria-label="Language">
      {SUPPORTED_LANGUAGES.map((lng) => (
        <button
          key={lng}
          type="button"
          aria-pressed={active === lng}
          className={active === lng ? 'lang-btn active' : 'lang-btn'}
          onClick={() => i18n.changeLanguage(lng)}
        >
          {lng.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
