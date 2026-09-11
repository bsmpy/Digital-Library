import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import uz from './locales/uz.json'
import ru from './locales/ru.json'
import en from './locales/en.json'

/** Shared with api.js, which sends the value as the Accept-Language header. */
export const LANGUAGE_STORAGE_KEY = 'library_lang'
export const SUPPORTED_LANGUAGES = ['uz', 'ru', 'en']

function initialLanguage() {
  const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY)
  if (SUPPORTED_LANGUAGES.includes(saved)) return saved
  const browser = (navigator.language || 'uz').slice(0, 2).toLowerCase()
  return SUPPORTED_LANGUAGES.includes(browser) ? browser : 'uz'
}

i18n.use(initReactI18next).init({
  resources: {
    uz: { translation: uz },
    ru: { translation: ru },
    en: { translation: en }
  },
  lng: initialLanguage(),
  supportedLngs: SUPPORTED_LANGUAGES,
  fallbackLng: 'uz',
  interpolation: { escapeValue: false }
})

// Keep <html lang> in sync so screen readers and search engines see the change.
function applyDocumentLanguage(lng) {
  document.documentElement.setAttribute('lang', lng)
}
applyDocumentLanguage(i18n.language)
i18n.on('languageChanged', (lng) => {
  applyDocumentLanguage(lng)
  localStorage.setItem(LANGUAGE_STORAGE_KEY, lng)
})

export default i18n
