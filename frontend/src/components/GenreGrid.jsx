import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

export default function GenreGrid({ genres = [], activeGenre = 'all', onChange }) {
  const { t } = useTranslation()

  const orderedGenres = useMemo(
    () => (Array.isArray(genres) ? genres.filter(Boolean) : []),
    [genres],
  )

  if (!orderedGenres.length) return null

  return (
    <section className="genre-section">
      <div className="container">
        <div className="genre-title-box">
          <h3 className="genre-title">{t('genres')}</h3>
          <div className="genre-title-line" />
        </div>

        <div className="genre-grid eight-per-row">
          <button
            type="button"
            aria-pressed={activeGenre === 'all'}
            className={activeGenre === 'all' ? 'genre-btn active' : 'genre-btn'}
            onClick={() => onChange?.('all')}
          >
            {t('all')}
          </button>

          {orderedGenres.map((genre) => (
            <button
              type="button"
              key={genre.id ?? genre.slug}
              aria-pressed={activeGenre === genre.slug}
              className={activeGenre === genre.slug ? 'genre-btn active' : 'genre-btn'}
              onClick={() => onChange?.(genre.slug)}
            >
              {genre.name || genre.name_uz}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
