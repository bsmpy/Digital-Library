import { useEffect, useState } from 'react'
import { FaBookOpen } from 'react-icons/fa'

/**
 * Book cover with a local fallback. The previous placehold.co placeholder was
 * an external request that fails on a closed network and left a broken image.
 */
export default function BookCover({ src, alt = '', className = '' }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => { setFailed(false) }, [src])

  if (!src || failed) {
    return (
      <div className={`book-cover-fallback ${className}`.trim()} role="img" aria-label={alt}>
        <FaBookOpen aria-hidden="true" />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}
