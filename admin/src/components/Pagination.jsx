import { FaChevronLeft, FaChevronRight } from 'react-icons/fa'
import { useAdminLang } from '../i18n.jsx'

function visiblePages(currentPage, totalPages) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1)

  const candidates = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1])
  if (currentPage <= 3) [2, 3, 4].forEach((page) => candidates.add(page))
  if (currentPage >= totalPages - 2) [totalPages - 3, totalPages - 2, totalPages - 1].forEach((page) => candidates.add(page))

  const pages = [...candidates].filter((page) => page >= 1 && page <= totalPages).sort((a, b) => a - b)
  const result = []
  pages.forEach((page, index) => {
    if (index > 0 && page - pages[index - 1] > 1) result.push(`ellipsis-${page}`)
    result.push(page)
  })
  return result
}

export default function Pagination({
  page,
  pageSize,
  totalItems,
  totalPages,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [12, 24, 48],
  loading = false,
}) {
  const { t } = useAdminLang()
  if (!totalItems) return null

  const firstItem = (page - 1) * pageSize + 1
  const lastItem = Math.min(page * pageSize, totalItems)

  return (
    <div className="pagination-wrap">
      <div className="pagination-summary">
        <strong>{firstItem}–{lastItem}</strong>
        <span>{t('of')} {totalItems}</span>
      </div>

      <div className="pagination-controls" aria-label={t('pagination')}>
        <button
          type="button"
          className="pagination-arrow"
          onClick={() => onPageChange(page - 1)}
          disabled={loading || page <= 1}
          title={t('previous')}
          aria-label={t('previous')}
        >
          <FaChevronLeft />
        </button>

        <div className="pagination-pages">
          {visiblePages(page, totalPages).map((item) => typeof item === 'number' ? (
            <button
              type="button"
              key={item}
              className={`pagination-page ${item === page ? 'active' : ''}`}
              onClick={() => onPageChange(item)}
              disabled={loading || item === page}
              aria-current={item === page ? 'page' : undefined}
            >
              {item}
            </button>
          ) : <span className="pagination-ellipsis" key={item}>…</span>)}
        </div>

        <button
          type="button"
          className="pagination-arrow"
          onClick={() => onPageChange(page + 1)}
          disabled={loading || page >= totalPages}
          title={t('next')}
          aria-label={t('next')}
        >
          <FaChevronRight />
        </button>
      </div>

      {onPageSizeChange && (
        <label className="pagination-size">
          <span>{t('perPage')}</span>
          <select value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))} disabled={loading}>
            {pageSizeOptions.map((size) => <option key={size} value={size}>{size}</option>)}
          </select>
        </label>
      )}
    </div>
  )
}
