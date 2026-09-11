import { useTranslation } from 'react-i18next'
import { FaGraduationCap } from 'react-icons/fa'

const SERVICES = [
  { key: 'coursera', title: 'Coursera', subtitleKey: 'serviceCoursera', letter: 'C', href: 'https://www.coursera.org/', color: 'blue' },
  { key: 'duolingo', title: 'Duolingo', subtitleKey: 'serviceDuolingo', letter: 'D', href: 'https://www.duolingo.com/', color: 'green' },
  { key: 'khan', title: 'Khan Academy', subtitleKey: 'serviceKhan', letter: 'K', href: 'https://www.khanacademy.org/', color: 'purple' },
  { key: 'udemy', title: 'Udemy', subtitleKey: 'serviceUdemy', letter: 'U', href: 'https://www.udemy.com/', color: 'violet' },
  { key: 'kaggle', title: 'Kaggle', subtitleKey: 'serviceKaggle', letter: 'K', href: 'https://www.kaggle.com/', color: 'cyan' },
  { key: 'library', title: 'Ziyouz', subtitleKey: 'serviceLibrary', letter: 'Z', href: 'https://ziyouz.com/', color: 'orange' },
  { key: 'aistudy', title: 'AI-Study', subtitleKey: 'serviceEdx', letter: 'A', href: 'https://omp.aistudy.uz/', color: 'red' },
  { key: 'itstudy', title: 'IT-Study', subtitleKey: 'serviceFutureLearn', letter: 'I', href: 'https://aileaders.uz/courses?platform=itstudy', color: 'teal' },
]

export default function InteractiveServices() {
  const { t } = useTranslation()

  return (
    <section className="interactive-services">
      <div className="container">
        <div className="interactive-title">
          <span className="interactive-title-icon"><FaGraduationCap aria-hidden="true" /></span>
          <h2>{t('interactiveServices')}</h2>
        </div>

        <div className="interactive-grid">
          {SERVICES.map((item) => (
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`interactive-card ${item.color}`}
              key={item.key}
            >
              <div className="interactive-letter">{item.letter}</div>
              <div className="interactive-info">
                <h3>{item.title}</h3>
                <p>{t(item.subtitleKey)}</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
