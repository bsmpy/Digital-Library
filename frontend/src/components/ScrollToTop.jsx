import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/** Navigating to another route used to keep the previous scroll offset. */
export default function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [pathname])

  return null
}
