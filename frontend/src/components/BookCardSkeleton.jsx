export default function BookCardSkeleton() {
  return (
    <div className="book-card skeleton-card" aria-hidden="true">
      <div className="skeleton-block skeleton-cover" />
      <div className="book-body">
        <div className="skeleton-block skeleton-line wide" />
        <div className="skeleton-block skeleton-line" />
        <div className="skeleton-block skeleton-line short" />
        <div className="skeleton-block skeleton-btn" />
      </div>
    </div>
  )
}
